// Iconos propios en SVG (trazo de 1.8 sobre rejilla de 24).
const P = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.6-4.6"/>',
  more: '<circle cx="12" cy="5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="19" r="1.2" fill="currentColor"/>',
  editText: '<path d="M3 6.5V4.5h10v2M8 4.5v13M6 17.5h4"/><path d="M18 8v11M16 8h4M16 19h4"/>',
  addText: '<path d="M3 6.5V4.5h10v2M8 4.5v13M6 17.5h4"/><path d="M18 12v7M14.5 15.5h7"/>',
  highlight: '<path d="M13.5 4.5l5 5-7.5 7.5H7.5V13z"/><path d="M4 20.5h16"/>',
  draw: '<path d="M3 17c3-7 5 4 8-2s4-7 10-4"/>',
  shapes: '<rect x="3" y="3" width="10.5" height="10.5" rx="1.5"/><circle cx="15.5" cy="15.5" r="5.5"/>',
  cover: '<path d="M5.6 14.6l8-8a2 2 0 012.8 0l3 3a2 2 0 010 2.8L13 18.9H9.4z"/><path d="M10 10.2l5.8 5.8M8 20.5h12"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M21 16l-5-5-9 9"/>',
  signature: '<path d="M3 16c2-1 4-9 6-9s-1 9 1 9 3-4 4.5-4 1 3 2.5 3 2-1 4-1"/><path d="M3 20.5h18"/>',
  ocr: '<path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3"/><path d="M8 9h8M8 12h8M8 15h5"/>',
  pages: '<path d="M8 7V5a1 1 0 011-1h10a1 1 0 011 1v12a1 1 0 01-1 1h-3"/><rect x="4" y="7" width="12" height="14" rx="1"/>',
  save: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>',
  share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1"/>',
  print: '<path d="M7 8V4h10v4M7 17H5a1 1 0 01-1-1v-6a2 2 0 012-2h12a2 2 0 012 2v6a1 1 0 01-1 1h-2"/><path d="M7 14h10v6H7z"/>',
  trash: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13M10.5 11v5.5M13.5 11v5.5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',
  rotateCw: '<path d="M20 11a8 8 0 10-2.3 6.2"/><path d="M20 4v7h-7"/>',
  rotateCcw: '<path d="M4 11a8 8 0 112.3 6.2"/><path d="M4 4v7h7"/>',
  left: '<path d="M14 6l-6 6 6 6"/>',
  right: '<path d="M10 6l6 6-6 6"/>',
  up: '<path d="M6 14l6-6 6 6"/>',
  down: '<path d="M6 10l6 6 6-6"/>',
  file: '<path d="M7 3h7l5 5v12a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1z"/><path d="M14 3v5h5"/>',
  camera: '<path d="M4 8h3l1.5-2.5h7L17 8h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle cx="12" cy="13.2" r="3.4"/>',
  extract: '<path d="M12 14V3M8 7l4-4 4 4M5 13v6a1 1 0 001 1h12a1 1 0 001-1v-6"/>',
  pencil: '<path d="M4 20h4L18.5 9.5l-4-4L4 16z"/><path d="M13 7l4 4"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/>',
  text: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>',
  rect: '<rect x="4" y="6" width="16" height="12" rx="1.5"/>',
  ellipse: '<ellipse cx="12" cy="12" rx="8.5" ry="6.5"/>',
  line: '<path d="M5 19L19 5"/>',
  arrow: '<path d="M5 19L19 5M11 5h8v8"/>',
  underline: '<path d="M7 4v7a5 5 0 0010 0V4M5 20.5h14"/>',
  strike: '<path d="M4 12h16"/><path d="M16.5 7.5c-.6-2-2.300-3-4.500-3-2.600 0-4.500 1.400-4.500 3.500 0 1.300.7 2.300 2 3M7 16c.5 2.200 2.400 3.500 5 3.500 2.800 0 4.800-1.400 4.800-3.700 0-.7-.2-1.300-.5-1.800"/>',
  blank: '<path d="M7 3h7l5 5v12a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1z"/><path d="M14 3v5h5M12 11.500v6M9 14.500h6"/>',
  shield: '<path d="M12 3l7 3v5.500c0 4.300-2.900 7.700-7 9.500-4.100-1.800-7-5.200-7-9.500V6z"/><path d="M9 12l2.200 2.200L15 10.500"/>',
  certificate: '<circle cx="12" cy="9.5" r="5.5"/><path d="M9.6 9.6l1.7 1.7 3.1-3.3"/><path d="M8.6 14.4L7 21l5-2.6 5 2.6-1.6-6.6"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2.5 2.5M14 9l2 2"/>',
  idcard: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.6-1.600 5.400-1.600 6 0M14 10h4M14 13.500h4"/>',
  hand: '<path d="M8.500 12V5.800a1.500 1.500 0 013 0V11M11.500 10.500V4.700a1.500 1.500 0 013 0V11M14.500 11V6.200a1.500 1.500 0 013 0V15a6 6 0 01-6 6h-.800a5 5 0 01-4-2l-3.400-4.700a1.500 1.500 0 012.300-1.900L8.500 15"/>',
};

export function icon(name, size = 24) {
  const span = document.createElement('span');
  span.className = 'icon';
  span.innerHTML =
    `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" ` +
    `stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;
  return span;
}
