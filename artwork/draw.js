// Each SVG is self-contained. Namespace local patterns and symbols per copy.
const Art = (() => {
  const drawings = new Map();
  let serial = 0;
  function add(key, body, defs = '', width = 96, height = width) {
    drawings.set(key, {body, defs, width, height});
  }
  function svg(key, title = '') {
    const drawing = drawings.get(key);
    if (!drawing) return '';
    const {body, defs, width, height} = drawing;
    const prefix = title ? key : 'a' + (++serial);
    const scope = s => s.replace(/(id="|href="#|url\(#)/g, '$1' + prefix + '-');
    const label = title ? 'role="img"' : 'aria-hidden="true" focusable="false"';
    const caption = title ? '<title>' + title.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</title>' : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" class="art" viewBox="0 0 ${width} ${height}" ${label}>${caption}
      ${defs ? '<defs>' + scope(defs) + '</defs>' : ''}
      <g stroke-linecap="round" stroke-linejoin="round">${scope(body)}</g>
    </svg>`;
  }
  const repeat = (n, fn) => Array.from({length:n}, (_, i) => fn(i)).join('');
  const use = (id, transform = '') => `<use xlink:href="#${id}" transform="${transform}"/>`;
  const logo = (key, color, x, y, size) =>
    `<g transform="translate(${x} ${y}) scale(${size / 24})">${color ? ICON[key].replaceAll('currentColor', color) : ICON[key]}</g>`;
  return {add, svg, repeat, use, logo};
})();

// Equal-scale isometric axes. The horizontal edges rise or fall at 30°.
// Each face is drawn in its own 2D coordinates starting at its upper left.
const Iso = (() => {
  const cos = Math.sqrt(3) / 2;
  const face = (axes, x, y, body) => `<g transform="matrix(${axes} ${x} ${y})">${body}</g>`;
  const front = (x, y, body) => face(`${cos} .5 0 1`, x, y, body);
  const side = (x, y, body) => face(`${cos} -.5 0 1`, x, y, body);
  const top = (x, y, body) => face(`${cos} .5 ${-cos} .5`, x, y, body);
  const place = (x, y, scale, body) => `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
  function block(w, d, h, lid, panel, end, x = 120, y = 108) {
    const left = x - cos * (w + d) / 2;
    const back = y - (w + d) / 4 - h / 2;
    return top(left + cos*d, back, lid) + side(left + cos*w, back + (w+d)/2, end)
      + front(left, back + d/2, panel);
  }
  const add = (key, body, defs) => Art.add(key, body, defs, 240, 216);
  return {cos, front, side, top, place, block, add};
})();
