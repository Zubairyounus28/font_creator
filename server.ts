import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase body limit for image uploads
app.use(express.json({ limit: '10mb' }));

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// API endpoint to analyze handwriting image
app.post("/api/analyze-handwriting", async (req, res) => {
  try {
    const { imageData, mimeType } = req.body;
    if (!imageData) {
      return res.status(400).json({ error: "No image data provided" });
    }

    // strip base64 content header if present
    const cleanedBase64 = imageData.replace(/^data:image\/\w+;base64,/, "");

    const prompt = `You are an expert master typographer, font outline engineer, and computer vision model.
Analyze the uploaded image of handwriting with extreme care and precision. The user wants the resulting font system to match their EXACT visual writing style rather than a generic stylized vector.

Follow these strict rules to capture and extract their visual signature:
1. Stroke Fidelity: Identify if the writing was done with a fine tip pen, rollerball, marker, or pencil. Re-shape the outlines to reflect the correct pen thickness/weight.
2. Angle & Slant: Pay close attention to the slant angle of the letters relative to the baseline (e.g., vertical vs. slanted slightly to the right).
3. Letter Morphology: Analyze all characters visible in the text (such as printed/cursive letters, loops on 'g', 'y', 'p', or roundness of 'o', 'a', 'e'). Replicate these exact visual curves in your generated SVG paths.
4. Canvas Positioning & Baseline (y=800):
   - All characters must fit inside a virtual em-box canvas of 1000px width by 1000px height (viewBox="0 0 1000 1000").
   - y goes from 0 (top of the canvas) to 1000 (bottom of the canvas).
   - y=800 is the baseline. Letters like 'A', 'B', 'a', 'o', 'x', 't' MUST sit nicely on this line.
   - Ascenders (such as 'b', 'd', 'h', 'k', 'l', 't' and all Cap letters) start near y=150 and go down to baseline y=800.
   - Standard lowercase letters ('a', 'c', 'e', 'm', 'n', 'o', 'r', 's', 'u', 'v', 'w', 'x', 'z') sit between x-height y=450 and baseline y=800.
   - Descenders (such as 'g', 'j', 'p', 'q', 'y') start near y=450, descend past baseline y=800, and end around y=980.
5. Path Requirements:
   - Every path ('d' attribute) MUST be a valid closed SVG outline path consisting of uppercase commands M, L, C, Q, Z.
   - Every path MUST be closed (ending with 'Z' or 'z') so it renders filled, rather than single-stroke pencil lines. Do not produce overlapping self-intersecting loops that clip.
6. Systemic Extrapolation:
   - For characters that are NOT visible in the provided image sheet (e.g., punctuation symbols, specific rare letters, or matching numbers), carefully interpolate their shapes. Construct them to share identical pen characteristics: same slope angle, matching stroke thickness, and corresponding curved terminations.
   - Generaly construct the ENTIRE standard latin character set (A-Z, a-z, 0-9, and symbols !, ?, ., ,, -, +, =, space).

Produce a highly-authentic font dataset. Return the result as clean JSON matching the requested schema.`;

    const imagePart = {
      inlineData: {
        mimeType: mimeType || "image/png",
        data: cleanedBase64,
      },
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [imagePart, prompt],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            message: { 
              type: Type.STRING, 
              description: "A friendly, encouraging greeting summarizing the extraction analysis." 
            },
            styleNotes: { 
              type: Type.STRING, 
              description: "Detailed observations about their handwriting (slant, speed, weight, ascender length, etc.)." 
            },
            slant: { 
              type: Type.STRING, 
              enum: ["normal", "slanted-left", "slanted-right"],
              description: "Dominant slant ratio." 
            },
            weight: { 
              type: Type.STRING, 
              enum: ["thin", "medium", "bold"],
              description: "Extracted weight class." 
            },
            connections: { 
              type: Type.STRING, 
              enum: ["cursive", "separated", "mixed"],
              description: "Whether the letters connect." 
            },
            glyphs: {
              type: Type.ARRAY,
              description: "List of all generated characters and their vector paths mapping.",
              items: {
                type: Type.OBJECT,
                properties: {
                  char: { 
                    type: Type.STRING, 
                    description: "Single-char item like 'A', 'b', '3', '?'" 
                  },
                  path: { 
                    type: Type.STRING, 
                    description: "Polished Font SVG d-path using M, L, C, Q, Z with coords flipped or normalized (x: 0..1000, y: 0..1000). Marks closed paths." 
                  }
                },
                required: ["char", "path"]
              }
            }
          },
          required: ["message", "styleNotes", "slant", "weight", "connections", "glyphs"]
        },
      },
    });

    const resultText = response.text || "{}";
    const data = JSON.parse(resultText);
    res.json(data);
  } catch (error: any) {
    console.error("Error in handwriting analysis:", error);
    res.status(500).json({ error: error.message || "Failed to analyze image" });
  }
});

// API endpoint to enhance or modify glyphs using AI instructions
app.post("/api/enhance-glyphs", async (req, res) => {
  try {
    const { glyphs, instruction } = req.body;
    if (!glyphs || !Array.isArray(glyphs)) {
      return res.status(400).json({ error: "Invalid glyphs list provided" });
    }

    const prompt = `You are a professional typographic designer. You have been given a set of handwriting glyphs represented as SVG paths inside a 1000x1000 top-down em-box where y=800 is the baseline.
Your goal is to enhance/transform these glyphs based on the user's instructions.

User Instruction: "${instruction}"

Instructions:
1. Re-calculate and output the updated SVG paths for each character following this instruction.
2. For example:
   - If "make bolder": expand outer paths outwards or make loops thicker.
   - If "make it slanted-right/italic": apply linear shears to the X coordinates relative to the baseline (e.g. x_new = x_old + (800 - y_old) * slant_factor).
   - If "smooth the curves": simplify control points, remove jagged corners, ensure bezier handles align nicely.
   - If "height align / sit on baseline": make sure the lowest points of capital letters sit exactly at y=800, and adjust lowercase ascenders uniformly.
   - If they request accented/special characters (like 'á', 'é', 'ü', 'ñ'): create them using the glyph forms of 'a', 'e', 'u', 'n' plus a matching accent mark drawn in the same style in the top area (y < 450).
3. Do not change the overall hand-drawn aesthetic, but apply the instruction cleanly.
4. Output valid closed SVG d-paths inside the 1000x1000 em-box. Ensure you cover all characters present in the inputs, and any newly requested characters.

Return the modified glyph coordinates as JSON matching the schema.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        { text: `Glyphs input: ${JSON.stringify(glyphs.slice(0, 80))}` }, // send a slice to keep prompt payload reasonable if very large, but can send all since it fits easily.
        { text: prompt }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            message: { 
              type: Type.STRING, 
              description: "Brief summary of what optimizations were applied to the glyphs." 
            },
            glyphs: {
              type: Type.ARRAY,
              description: "The modified list of all characters and their updated paths.",
              items: {
                type: Type.OBJECT,
                properties: {
                  char: { type: Type.STRING },
                  path: { type: Type.STRING }
                },
                required: ["char", "path"]
              }
            }
          },
          required: ["message", "glyphs"]
        },
      }
    });

    const resultText = response.text || "{}";
    const data = JSON.parse(resultText);
    res.json(data);
  } catch (error: any) {
    console.error("Error in glyph enhancement:", error);
    res.status(500).json({ error: error.message || "Failed to enhance glyphs" });
  }
});

// Vite Server Configuration Integration
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: any, res: any) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server starting on http://0.0.0.0:${PORT}`);
  });
}

startServer();
