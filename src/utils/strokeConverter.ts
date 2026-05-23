export interface Point {
  x: number;
  y: number;
}

/**
 * Converts a single stroke (sequence of raw mouse points) into a closed
 * polygon ribbon outline. This is necessary because OpenType fonts require
 * closed filled shapes rather than open line strokes.
 */
export function outlineStroke(points: Point[], thickness: number = 30): string {
  if (points.length < 2) return '';

  const leftSide: Point[] = [];
  const rightSide: Point[] = [];

  for (let i = 0; i < points.length; i++) {
    const cur = points[i];
    
    // Determine direction vector
    let dx = 0;
    let dy = 0;

    if (i === 0) {
      dx = points[1].x - cur.x;
      dy = points[1].y - cur.y;
    } else if (i === points.length - 1) {
      dx = cur.x - points[i - 1].x;
      dy = cur.y - points[i - 1].y;
    } else {
      dx = points[i + 1].x - points[i - 1].x;
      dy = points[i + 1].y - points[i - 1].y;
    }

    const nLen = Math.sqrt(dx * dx + dy * dy);
    if (nLen === 0) continue;

    // Perpendicular normal vector
    const nx = -dy / nLen;
    const ny = dx / nLen;

    // Left and right boundary points offset by thickness
    leftSide.push({
      x: Math.round(cur.x + nx * (thickness / 2)),
      y: Math.round(cur.y + ny * (thickness / 2))
    });

    rightSide.push({
      x: Math.round(cur.x - nx * (thickness / 2)),
      y: Math.round(cur.y - ny * (thickness / 2))
    });
  }

  if (leftSide.length === 0) return '';

  // Construct SVG path starting from first left point, passing to last,
  // crossing to right side and tracing backwards, then closing.
  let d = `M ${leftSide[0].x} ${leftSide[0].y}`;
  for (let i = 1; i < leftSide.length; i++) {
    d += ` L ${leftSide[i].x} ${leftSide[i].y}`;
  }
  
  // Connect cleanly at end Cap
  for (let i = rightSide.length - 1; i >= 0; i--) {
    d += ` L ${rightSide[i].x} ${rightSide[i].y}`;
  }

  d += ' Z';
  return d;
}

/**
 * Combines multiple stroke ribbons into a single SVG path.
 */
export function combineStrokeOutlines(strokes: Point[][], thickness: number = 30): string {
  return strokes
    .map((s) => outlineStroke(s, thickness))
    .filter((d) => d !== '')
    .join(' ');
}
