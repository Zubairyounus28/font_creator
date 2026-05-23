import * as opentype from 'opentype.js';
import { UserGlyph, FontMeta } from '../types';

/**
 * Parses an SVG path "d" string and converts it to an opentype.js Path.
 * Flips the Y axis so that 0 is the baseline and 800 is the ascender height
 * in the font coordinate system (which maps from 1000 top-down in standard SVG).
 */
export function parseSvgPathToOpentype(d: string): opentype.Path {
  const path = new opentype.Path();
  if (!d) return path;

  // Regular expression to match SVG path commands and their arguments
  const commandRegex = /([MLHVCSQTAZmlhvcsqtaz])([^MLHVCSQTAZmlhvcsqtaz]*)/g;
  let match;

  // We map (0, 0) top-down to (0, 800) bottom-up in the font em-box
  // Formula: fontY = 800 - svgY
  const flipY = (y: number) => 800 - y;

  let lastX = 0;
  let lastY = 0;

  // Track subpath start for closure
  let startX = 0;
  let startY = 0;

  // Helper to parse numbers safely
  const parseNumbers = (str: string): number[] => {
    return (str.trim().match(/[-+]?[0-9]*\.?[0-9]+/g) || []).map(Number);
  };

  while ((match = commandRegex.exec(d)) !== null) {
    const cmd = match[1];
    const args = parseNumbers(match[2]);

    switch (cmd) {
      case 'M':
      case 'm': {
        for (let i = 0; i < args.length; i += 2) {
          if (i + 1 >= args.length) break;
          let x = args[i];
          let y = args[i + 1];
          if (cmd === 'm') {
            x += lastX;
            y += lastY;
          }
          path.moveTo(x, flipY(y));
          lastX = x;
          lastY = y;
          if (i === 0) {
            startX = x;
            startY = y;
          }
        }
        break;
      }
      case 'L':
      case 'l': {
        for (let i = 0; i < args.length; i += 2) {
          if (i + 1 >= args.length) break;
          let x = args[i];
          let y = args[i + 1];
          if (cmd === 'l') {
            x += lastX;
            y += lastY;
          }
          path.lineTo(x, flipY(y));
          lastX = x;
          lastY = y;
        }
        break;
      }
      case 'H':
      case 'h': {
        for (let i = 0; i < args.length; i++) {
          let x = args[i];
          if (cmd === 'h') {
            x += lastX;
          }
          path.lineTo(x, flipY(lastY));
          lastX = x;
        }
        break;
      }
      case 'V':
      case 'v': {
        for (let i = 0; i < args.length; i++) {
          let y = args[i];
          if (cmd === 'v') {
            y += lastY;
          }
          path.lineTo(lastX, flipY(y));
          lastY = y;
        }
        break;
      }
      case 'C':
      case 'c': {
        for (let i = 0; i < args.length; i += 6) {
          if (i + 5 >= args.length) break;
          let x1 = args[i];
          let y1 = args[i + 1];
          let x2 = args[i + 2];
          let y2 = args[i + 3];
          let x = args[i + 4];
          let y = args[i + 5];

          if (cmd === 'c') {
            x1 += lastX;
            y1 += lastY;
            x2 += lastX;
            y2 += lastY;
            x += lastX;
            y += lastY;
          }

          path.bezierCurveTo(x1, flipY(y1), x2, flipY(y2), x, flipY(y));
          lastX = x;
          lastY = y;
        }
        break;
      }
      case 'Q':
      case 'q': {
        for (let i = 0; i < args.length; i += 4) {
          if (i + 3 >= args.length) break;
          let x1 = args[i];
          let y1 = args[i + 1];
          let x = args[i + 2];
          let y = args[i + 3];

          if (cmd === 'q') {
            x1 += lastX;
            y1 += lastY;
            x += lastX;
            y += lastY;
          }

          path.quadraticCurveTo(x1, flipY(y1), x, flipY(y));
          lastX = x;
          lastY = y;
        }
        break;
      }
      case 'Z':
      case 'z': {
        path.close();
        lastX = startX;
        lastY = startY;
        break;
      }
      default:
        // Ignore unsupported complex SVG path commands like smooth curves (S, T) or arcs (A)
        // standard tools from Gemini generate basic M, L, C, Q, Z which is fully sufficient.
        break;
    }
  }

  return path;
}

/**
 * Compiles a list of user glyphs into a downloadable .TTF ArrayBuffer
 */
export function compileFont(glyphs: UserGlyph[], meta: FontMeta): ArrayBuffer {
  // We need a .notdef (undefined glyph) which is required for all TrueType fonts
  const notdefPath = new opentype.Path();
  notdefPath.moveTo(50, 0);
  notdefPath.lineTo(50, 800);
  notdefPath.lineTo(450, 800);
  notdefPath.lineTo(450, 0);
  notdefPath.closePath();

  const notdefGlyph = new opentype.Glyph({
    name: '.notdef',
    unicode: 0,
    advanceWidth: 500,
    path: notdefPath
  });

  const fontGlyphs = [notdefGlyph];

  // Map each UserGlyph to an opentype.Glyph
  glyphs.forEach((g) => {
    const oPath = parseSvgPathToOpentype(g.svgPath);
    
    const glyph = new opentype.Glyph({
      name: g.char === ' ' ? 'space' : `char_${g.char.charCodeAt(0)}`,
      unicode: g.unicode,
      advanceWidth: g.width,
      path: oPath
    });
    
    fontGlyphs.push(glyph);
  });

  const font = new opentype.Font({
    familyName: meta.familyName || 'HandwritingFont',
    styleName: meta.styleName || 'Regular',
    unitsPerEm: meta.unitsPerEm,
    ascender: meta.ascent,
    descender: meta.descent,
    glyphs: fontGlyphs
  });

  return font.toArrayBuffer();
}

/**
 * Generates WOFF-ready data url from compiled font
 */
export function loadFontInBrowser(fontArrayBuffer: ArrayBuffer, familyName: string): string {
  const blob = new Blob([fontArrayBuffer], { type: 'font/ttf' });
  const fontUrl = URL.createObjectURL(blob);

  // Register font face in document dynamically
  const fontFace = new FontFace(familyName, `url(${fontUrl})`);
  fontFace.load().then((loadedFace) => {
    // Add to document fonts
    document.fonts.add(loadedFace);
    console.log(`Successfully registered font: ${familyName}`);
  }).catch((err) => {
    console.error(`Failed to load dynamic FontFace ${familyName}:`, err);
  });

  return fontUrl;
}
