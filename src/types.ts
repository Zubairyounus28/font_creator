export interface Point {
  x: number;
  y: number;
}

export interface UserGlyph {
  char: string;
  unicode: number;
  svgPath: string; // SVG path "d" string in standard 1000x1000 top-down layout (0,0 is top-left, 800 is baseline, 1000 is height boundary)
  width: number;    // advance width (standard default: 600)
  lsb: number;      // left side bearing (standard: 30)
  rsb: number;      // right side bearing (standard: 30)
}

export interface FontMeta {
  familyName: string;
  styleName: string;
  unitsPerEm: number;
  ascent: number;
  descent: number;
}

export interface AiAnalysisResult {
  message: string;
  styleNotes: string;
  slant: 'normal' | 'slanted-left' | 'slanted-right';
  weight: 'thin' | 'medium' | 'bold';
  connections: 'cursive' | 'separated' | 'mixed';
  glyphs: { char: string; path: string }[];
}

export interface FontPreset {
  id: string;
  name: string;
  style: string;
  glyphs: Record<string, string>; // Map char -> path
}
