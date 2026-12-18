// Board maps: one 46-square loop on the same 16 x 9 grid, drawn around 1, 2 or 3 joined squares
let BOARD = 'square';
const MAPS = {
  // path: corners [column, row], clockwise. rects: [c1, c2, r1, r2] table pieces. inner: the history panel in 3D
  square: { name: 'Square', path: [[1,1],[16,1],[16,9],[1,9]], rects: [[1,16,1,9]], inner: [2,15,2,8] },
  double: { name: 'Twin Squares', path: [[1,1],[10,1],[10,4],[16,4],[16,9],[7,9],[7,6],[1,6]], rects: [[1,10,1,6],[7,16,4,9]], inner: [2,9,2,5] },
  triple: { name: 'Triple Squares', path: [[1,1],[7,1],[7,3],[11,3],[11,5],[16,5],[16,9],[9,9],[9,7],[5,7],[5,5],[1,5]], rects: [[1,7,1,5],[5,11,3,7],[9,16,5,9]], inner: [10,15,6,8] }
};
Object.values(MAPS).forEach(m => {
  m.cells = []; // [row, column] of every square, in walking order
  m.path.forEach(([c, r], i) => {
    const [c2, r2] = m.path[(i + 1) % m.path.length], n = Math.abs(c2 - c) + Math.abs(r2 - r);
    for (let k = 0; k < n; k++) m.cells.push([r + (r2 - r) * k / n, c + (c2 - c) * k / n]);
  });
});
const cellOf = i => MAPS[BOARD].cells[i];
// the host's choice, used by both the local menu and the online lobby
const mapPick = document.createElement('select');
Object.entries(MAPS).forEach(([k, m]) => mapPick.add(new Option(m.name, k)));
// On the joined-square maps there is no big middle, so flat and tilt views put the panel on the left
function placeCenter() {
  const root = document.documentElement, board = document.getElementById('board'), center = document.getElementById('center');
  const side = root.dataset.view !== 'full' && BOARD !== 'square';
  document.body.classList.toggle('sidepanel', side);
  if (side && center.parentNode === board) document.body.insertBefore(center, board);
  if (!side && center.parentNode !== board) board.append(center);
}
new MutationObserver(placeCenter).observe(document.documentElement, { attributes: true, attributeFilter: ['data-view'] });
