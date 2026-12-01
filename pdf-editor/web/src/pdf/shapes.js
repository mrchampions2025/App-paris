// Geometría compartida entre la vista (SVG) y la exportación (operadores PDF).

/** Suaviza un trazo a mano: devuelve comandos ['M',x,y] | ['Q',cx,cy,x,y] | ['L',x,y]. */
export function inkCommands(points) {
  const n = points.length / 2;
  if (n === 0) return [];
  const cmds = [['M', points[0], points[1]]];
  if (n === 1) {
    cmds.push(['L', points[0] + 0.01, points[1] + 0.01]);
    return cmds;
  }
  for (let i = 1; i < n - 1; i++) {
    const cx = points[i * 2];
    const cy = points[i * 2 + 1];
    cmds.push(['Q', cx, cy, (cx + points[i * 2 + 2]) / 2, (cy + points[i * 2 + 3]) / 2]);
  }
  cmds.push(['L', points[n * 2 - 2], points[n * 2 - 1]]);
  return cmds;
}

export function commandsToSvg(cmds, dx = 0, dy = 0) {
  const f = (v) => +v.toFixed(2);
  return cmds
    .map((c) => (c[0] === 'Q'
      ? `Q${f(c[1] - dx)} ${f(c[2] - dy)} ${f(c[3] - dx)} ${f(c[4] - dy)}`
      : `${c[0]}${f(c[1] - dx)} ${f(c[2] - dy)}`))
    .join('');
}

/** Tres vértices de la punta de una flecha que termina en (x2, y2). */
export function arrowHead(x1, y1, x2, y2, width) {
  const len = Math.max(8, width * 4.5);
  const half = len * 0.42;
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const bx = x2 - len * Math.cos(ang);
  const by = y2 - len * Math.sin(ang);
  return {
    tip: [x2, y2],
    left: [bx + half * Math.sin(ang), by - half * Math.cos(ang)],
    right: [bx - half * Math.sin(ang), by + half * Math.cos(ang)],
    base: [bx, by],
  };
}

/** Caja envolvente de cualquier objeto (en puntos de vista base). */
export function objectBounds(obj, measureText) {
  switch (obj.type) {
    case 'text': {
      const m = measureText(obj);
      return { x: obj.x, y: obj.y, w: m.w, h: m.h };
    }
    case 'ink': {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const path of obj.paths) {
        for (let i = 0; i < path.length; i += 2) {
          x0 = Math.min(x0, path[i]); x1 = Math.max(x1, path[i]);
          y0 = Math.min(y0, path[i + 1]); y1 = Math.max(y1, path[i + 1]);
        }
      }
      const pad = obj.width / 2 + 1;
      return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
    }
    case 'mark': {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const r of obj.rects) {
        x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y);
        x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h);
      }
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }
    case 'shape':
      if (obj.kind === 'line' || obj.kind === 'arrow') {
        const pad = Math.max(6, obj.width * 3);
        const x0 = Math.min(obj.x1, obj.x2), y0 = Math.min(obj.y1, obj.y2);
        return { x: x0 - pad, y: y0 - pad, w: Math.abs(obj.x2 - obj.x1) + pad * 2, h: Math.abs(obj.y2 - obj.y1) + pad * 2 };
      }
      return { x: obj.x, y: obj.y, w: obj.w, h: obj.h };
    default:
      return { x: obj.x, y: obj.y, w: obj.w, h: obj.h };
  }
}

/** Desplaza un objeto (dx, dy) puntos. */
export function translateObject(obj, dx, dy) {
  if (obj.type === 'ink') {
    obj.paths = obj.paths.map((p) => p.map((v, i) => v + (i % 2 ? dy : dx)));
  } else if (obj.type === 'mark') {
    obj.rects = obj.rects.map((r) => ({ ...r, x: r.x + dx, y: r.y + dy }));
  } else if (obj.type === 'shape' && (obj.kind === 'line' || obj.kind === 'arrow')) {
    obj.x1 += dx; obj.x2 += dx; obj.y1 += dy; obj.y2 += dy;
  } else {
    obj.x += dx; obj.y += dy;
  }
}
