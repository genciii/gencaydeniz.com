/* The town is the QR code for http://gencaydeniz.com/qr.html
   '#' is a building, '.' is a street. Do not move a square, or it stops scanning. */
const MAP = [
  '#######.#..#.##.#.#######',
  '#.....#...#####.#.#.....#',
  '#.###.#.#.#.##..#.#.###.#',
  '#.###.#.##.###....#.###.#',
  '#.###.#.#...#####.#.###.#',
  '#.....#...#...#.#.#.....#',
  '#######.#.#.#.#.#.#######',
  '...........##.###........',
  '####..#.#.#.#.####..###.#',
  '##.........#....#..#...#.',
  '.###.##..###.##.#.###....',
  '.##..#...##..##...#..##..',
  '#.##.##..#######.##.#.###',
  '.#..##.###..#########...#',
  '.#########....#.#...#.##.',
  '#...##.##.##..####.#.#..#',
  '......####...#..#########',
  '........##.#....#...#...#',
  '#######...#.#.#.#.#.#####',
  '#.....#........##...#..##',
  '#.###.#.....#...#####..##',
  '#.###.#.#.##.#...##.#.###',
  '#.###.#.######..########.',
  '#.....#.###..###....#.#..',
  '#######.#.#..##..########',
];

const N = MAP.length;
const ROAD = 2;                                  // empty road around the town, QR readers need it
const ME = [21, 21];                             // the small one in red, where the plan starts
const isBuilt = (x, y) => MAP[y]?.[x] === '#';
const noise = (x, y) => { const v = Math.sin(x * 12.99 + y * 78.23) * 43758.55; return v - Math.floor(v); };

/* A QR code has three big squares. They are the finished landmarks.
   The fourth corner never gets one, so there the town is still a plan. */
const LANDMARKS = [[0, 0, 2.8], [18, 0, 3.6], [0, 18, 3.2]];   // the lab, the campus, the team
const isPlan = (x, y) => x > 15 && y > 15 && x + y > 40;

function heightAt(x, y) {
  if (!isBuilt(x, y)) return 0;
  for (const [cx, cy, tall] of LANDMARKS) {
    const dx = x - cx, dy = y - cy;
    if (dx >= 0 && dx < 7 && dy >= 0 && dy < 7) return dx > 1 && dx < 5 && dy > 1 && dy < 5 ? tall : 1.1;
  }
  return 0.6 + noise(x, y) * 1.3;
}

const mix = (a, b, k) => '#' + [1, 3, 5].map(i =>
  Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

const cells = [];
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) cells.push([x, y, heightAt(x, y)]);

/* view: 0 = from straight above (the code), 1 = from the street side (the town) */
function drawTown(canvas, view) {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }

  const css = getComputedStyle(canvas), color = name => css.getPropertyValue('--' + name).trim();
  const street = color('street'), top = color('roof'), south = color('wall'), east = color('wall-2');
  const plan = color('plan'), red = color('red'), night = document.documentElement.dataset.time === 'night';

  const turn = view * Math.PI / 4, tilt = view * 0.94;
  const cos = Math.cos(turn), sin = Math.sin(turn), flat = Math.cos(tilt), up = Math.sin(tilt);
  const size = N + ROAD * 2, span = size * (cos + sin);
  const unit = Math.min(w / span, h / (span * flat + 1.4 * up)) * 0.995;
  const drop = h / 2 - 0.2 * up * unit;

  const at = (x, y, z = 0) => {
    x -= N / 2; y -= N / 2;
    return [w / 2 + (x * cos - y * sin) * unit, drop + ((x * sin + y * cos) * flat - z * up) * unit];
  };

  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  g.lineJoin = 'round';

  const path = points => { g.beginPath(); points.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); };
  const fill = (paint, ...points) => {           // the thin stroke closes hairline gaps between squares
    path(points); g.fillStyle = g.strokeStyle = paint; g.lineWidth = 0.8; g.fill(); g.stroke();
  };

  const a = -ROAD, b = N + ROAD;
  fill(color('kerb'), at(a, b), at(b, b), at(b, b, -0.7), at(a, b, -0.7));
  fill(color('kerb-2'), at(b, a), at(b, b), at(b, b, -0.7), at(b, a, -0.7));
  fill(mix(street, color('road'), view), at(a, a), at(b, a), at(b, b), at(a, b));   // outer road, only lit from above
  fill(street, at(-0.4, -0.4), at(N + 0.4, -0.4), at(N + 0.4, N + 0.4), at(-0.4, N + 0.4));

  const far = ([x, y]) => x * sin + y * cos;
  for (const [x, y, z] of [...cells].sort((p, q) => far(p) - far(q))) {
    if (!z) continue;

    const roof = [at(x, y, z), at(x + 1, y, z), at(x + 1, y + 1, z), at(x, y + 1, z)];
    if (isPlan(x, y)) {
      const solid = Math.max(0, 1 - view * 2.5);
      if (solid) { g.globalAlpha = solid; fill(top, ...roof); g.globalAlpha = 1; }
      if (view > 0.2) {
        g.globalAlpha = view; g.strokeStyle = plan; g.lineWidth = Math.max(0.8, unit * 0.075);
        path(roof); g.stroke();
        for (const [i, j] of [[0, 1], [1, 1], [1, 0]]) { g.beginPath(); g.moveTo(...at(x + i, y + j)); g.lineTo(...at(x + i, y + j, z)); g.stroke(); }
        g.globalAlpha = 1;
      }
      continue;
    }

    const low = (nx, ny) => isPlan(nx, ny) || !isBuilt(nx, ny) ? 0 : heightAt(nx, ny);
    const s = low(x, y + 1), e = low(x + 1, y);
    if (s < z) fill(south, at(x, y + 1, s), at(x + 1, y + 1, s), at(x + 1, y + 1, z), at(x, y + 1, z));
    if (e < z) fill(east, at(x + 1, y, e), at(x + 1, y + 1, e), at(x + 1, y + 1, z), at(x + 1, y, z));
    fill(top, ...roof);

    if (night && view > 0.5) for (let floor = 0.35; floor + 0.4 < z; floor += 0.75) {
      g.fillStyle = street;
      if (floor > s && noise(x + floor, y) > 0.45) { path([at(x + .32, y + 1, floor), at(x + .68, y + 1, floor), at(x + .68, y + 1, floor + .36), at(x + .32, y + 1, floor + .36)]); g.fill(); }
      if (floor > e && noise(x, y + floor) > 0.45) { path([at(x + 1, y + .32, floor), at(x + 1, y + .68, floor), at(x + 1, y + .68, floor + .36), at(x + 1, y + .32, floor + .36)]); g.fill(); }
    }
  }

  if (view > 0.05) {                             // me, carrying the next block. Gone when you look from above
    const [mx, my] = at(ME[0] + 0.5, ME[1] + 0.5), u = unit * up;
    const line = (paint, wide, ...points) => {
      g.beginPath(); points.forEach(([dx, dy], i) => g[i ? 'lineTo' : 'moveTo'](mx + dx * u, my - dy * u));
      g.strokeStyle = paint; g.lineWidth = wide * u; g.lineCap = 'round'; g.stroke();
    };
    g.globalAlpha = view;
    line(top, 0.24, [-0.24, 0], [-0.2, 0.7]); line(top, 0.24, [0.24, 0], [0.2, 0.7]);        // legs
    g.fillStyle = red;
    path([[-0.72, 0.45], [-0.4, 1.75], [0.4, 1.75], [0.62, 0.45], [0, 0.32]].map(([dx, dy]) => [mx + dx * u, my - dy * u])); g.fill();
    g.beginPath(); g.arc(mx, my - 2.15 * u, 0.56 * u, 0, 7); g.fill();                        // hood
    g.fillStyle = '#f0c9a4'; g.beginPath(); g.arc(mx + 0.14 * u, my - 2.1 * u, 0.33 * u, 0, 7); g.fill();
    const [bx, by] = [ME[0] + 1.15, ME[1] - 0.05], q = 0.95, l = 1.15;                         // the block
    fill(south, at(bx, by + q, l), at(bx + q, by + q, l), at(bx + q, by + q, l + q), at(bx, by + q, l + q));
    fill(east, at(bx + q, by, l), at(bx + q, by + q, l), at(bx + q, by + q, l + q), at(bx + q, by, l + q));
    fill(top, at(bx, by, l + q), at(bx + q, by, l + q), at(bx + q, by + q, l + q), at(bx, by + q, l + q));
    line(red, 0.3, [0.3, 1.5], [0.95, 0.98]);                                                  // the arm under it
    g.globalAlpha = 1; g.lineCap = 'butt';
  }
}

/* One town per page: it draws, tilts between the two views, and follows the lights. */
function startTown(canvas, { from, to, wait = 0 }) {
  let view = from, frame = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const draw = () => drawTown(canvas, view);
  const tilt = goal => {
    cancelAnimationFrame(frame);
    if (calm) { view = goal; return draw(); }
    const start = view, time = performance.now(), length = 1300;
    const step = now => {
      const k = Math.min(1, Math.max(0, (now - time) / length)), ease = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
      view = start + (goal - start) * ease; draw();
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };
  new ResizeObserver(draw).observe(canvas);
  if (to !== from) setTimeout(tilt, calm ? 0 : wait, to);
  return { draw, tilt };
}

/* Buttons. Their text always says what the next click does. */
function startPage(options) {
  const canvas = document.querySelector('.town'), town = startTown(canvas, options);
  const viewButton = document.querySelector('[data-view]'), lightButton = document.querySelector('[data-lights]');
  let above = options.to === 0;
  const look = () => {
    above = !above; town.tilt(above ? 0 : 1);
    canvas.parentElement.classList.toggle('above', above);
    viewButton.textContent = above ? 'Back to the street' : 'Look from above';
  };
  viewButton.onclick = canvas.onclick = look;
  const root = document.documentElement;
  const label = () => { lightButton.textContent = root.dataset.time === 'night' ? 'Lights off' : 'Lights on'; };
  lightButton.onclick = () => {
    root.dataset.time = root.dataset.time === 'night' ? 'day' : 'night';
    try { localStorage.setItem('gd-time', root.dataset.time); } catch {}
    label(); town.draw();
  };
  label(); town.draw();
}
