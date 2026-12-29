// Pixel players, painted from a few rectangles and cached. No image files.
const W = 36, H = 40, CX = 18, FOOT = 36;
const digitRows = { 0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71111', 8: '75757', 9: '75717' };
const SHOE = '#f7f7f5', BROWN = '#8a4a28';
const cache = new Map();

// pose: run, stand, up (arms high), plant (selling a juke), cut (bursting out of it),
// leap (over a tackler), tuck (spinning with two hands on the ball), stiff (one arm locked out)
function paint(g, p, { dir, pose, frame, number, ball, big }) {
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(CX + x, y + 2, w, h); };
  const running = pose === 'run' || pose === 'stiff';
  const swing = running ? Math.sin((frame / 6) * Math.PI * 2) : 0;
  const y0 = running ? -Math.round(Math.abs(Math.cos((frame / 6) * Math.PI * 2))) : pose === 'plant' ? 2 : 0;
  const wide = big ? 1 : 0, side = dir === 'side';

  // Legs
  if (pose === 'leap') {
    if (side) { r(-3, 23, 6, 4, p.pants); r(2, 22, 7, 4, p.pants); r(8, 24, 4, 5, p.sock); r(9, 28, 5, 2, SHOE); r(-8, 24, 6, 4, p.pants2); r(-13, 23, 5, 4, p.sock); r(-15, 22, 2, 4, SHOE); }
    else { r(-7, 21, 6, 5, p.pants); r(-8, 25, 5, 3, p.sock); r(-8, 27, 5, 2, SHOE); r(1, 23, 6, 4, p.pants2); r(4, 26, 5, 5, p.sock); r(5, 30, 5, 2, SHOE); }
  } else if (pose === 'plant' || pose === 'cut') {
    // Wide base, outside foot dug in. Faces right; flipped for left.
    const far = pose === 'plant' ? 8 : -9, near = pose === 'plant' ? -4 : 4;
    r(-5, 23 + y0, 5, 4, p.pants); r(0, 23 + y0, 5, 4, p.pants2);
    r(Math.round(far * 0.55) - 2, 26 + y0, 4, 3, far > 0 ? p.pants2 : p.pants); r(far - 2, 28 + y0, 4, 3, p.sock); r(far - 2, 31, 6, 2, SHOE);
    r(near - 2, 26 + y0, 4, 4, p.sock); r(near - 2, 30, 5, 2, SHOE);
  } else if (side) {
    const a = Math.round(swing * 5), leg = (x, c1, c2) => {
      r(-2 + Math.round(x * 0.4), 23 + y0, 4, 4, c1); r(-2 + x, 26 + y0, 4, 4, p.sock);
      r(-2 + x, 30 + y0 - (x < -2 ? 2 : 0), 5, 2, c2);
    };
    leg(-a, p.pants2, '#c9c9c9'); leg(a, p.pants, SHOE);
  } else {
    const lift = (s) => Math.round(Math.max(0, s) * 4), leg = (x, up, c) => {
      const h = 4 - Math.ceil(up / 2);
      r(x, 23 + y0, 5, 4, c); r(x + (x < 0 ? 0 : 1), 27 + y0, 4, h, p.sock); r(x + (x < 0 ? 0 : 1), 27 + y0 + h, 4, 2, SHOE);
    };
    leg(-6, lift(swing), p.pants); leg(1, lift(-swing), p.pants2);
  }

  const body = side ? 5 : 6;
  if (side && pose !== 'tuck') { const a = pose === 'leap' ? 5 : Math.round(-swing * 4); r(-2 + a, 16 + y0, 3, 5, p.sleeve); }
  r(-body, 20 + y0, body * 2, 4, p.pants); r(body - 3, 20 + y0, 3, 4, p.pants2);
  r(-body - wide, 12 + y0, body * 2 + wide * 2, 9, p.shirt); r(body - 3, 12 + y0, 3 + wide, 9, p.shirt2);
  const pad = side ? 6 : 8;
  r(-pad - wide, 11 + y0, (pad + wide) * 2, 4, p.shirt); r(pad - 3, 11 + y0, 3 + wide, 4, p.shirt2);
  r(-pad - wide, 11 + y0, (pad + wide) * 2, 1, p.sleeve);

  // Arms
  if (pose === 'up') {
    for (const s of [-1, 1]) { const x = s < 0 ? -10 : 7; r(x, 6, 3, 6, p.sleeve); r(x, 1, 3, 5, p.skin); r(x, 0, 3, 2, SHOE); }
  } else if (pose === 'tuck') {
    if (side) { r(-2, 14, 6, 4, p.sleeve); r(1, 16, 6, 4, BROWN); r(2, 17, 3, 1, '#fff'); r(3, 15, 4, 2, p.skin); }
    else if (dir === 'down') { r(-9, 13, 3, 4, p.sleeve); r(6, 13, 3, 4, p.sleeve); r(-4, 16, 8, 4, BROWN); r(-1, 17, 3, 1, '#fff'); r(-7, 16, 4, 3, p.skin); r(3, 16, 4, 3, p.skin); }
    else { r(-9, 13, 3, 5, p.sleeve); r(6, 13, 3, 5, p.sleeve); }
  } else if (pose === 'stiff') { // faces right; flipped for left
    r(-10, 14 + y0, 3, 5, p.sleeve); r(-9, 16 + y0, 4, 6, BROWN); r(-8, 17 + y0, 1, 3, '#fff');
    r(7, 11 + y0, 4, 4, p.sleeve); r(11, 11 + y0, 4, 3, p.skin); r(14, 9 + y0, 3, 6, SHOE);
  } else if (pose === 'plant' || pose === 'cut') {
    const out = pose === 'plant' ? 8 : -12; // free arm thrown out for balance
    r(out, 12 + y0, 4, 3, p.sleeve); r(out + (out > 0 ? 3 : -3), 11 + y0, 4, 3, p.skin);
    r(pose === 'plant' ? -9 : 4, 14 + y0, 4, 5, p.sleeve); r(pose === 'plant' ? -8 : 5, 16 + y0, 4, 6, BROWN); r(pose === 'plant' ? -7 : 6, 17 + y0, 1, 3, '#fff');
  } else if (side) {
    const a = ball ? 2 : Math.round(swing * 4);
    r(-1 + Math.round(a / 2), 14 + y0, 4, 4, p.sleeve); r(a, 17 + y0, 4, 4, p.skin);
    if (ball) { r(3, 16 + y0, 6, 4, BROWN); r(4, 16 + y0, 3, 1, '#ffffff'); }
  } else {
    const a = pose === 'leap' ? 0 : Math.round(swing * 3), up = pose === 'leap' ? 4 : 0, arm = (x, dy, hold) => {
      r(x, 13 + y0 - up, 3, 4, p.sleeve);
      if (hold) r(x + (x < 0 ? 1 : -1), 16 + y0, 3, 3, p.skin); else { r(x - (up ? 2 : 0), (up ? 7 : 17) + y0 + dy, 3, 3, p.skin); r(x - (up ? 2 : 0), (up ? 6 : 20) + y0 + dy, 3, 1, SHOE); }
    };
    arm(-10 - wide, -a, false); arm(7 + wide, a, ball);
    if (ball) { r(6, 15 + y0, 4, 6, BROWN); r(7, 16 + y0, 1, 3, '#ffffff'); }
  }

  // Number
  if (!side && !(pose === 'tuck' && dir === 'down')) {
    const text = String(number), x0 = text.length === 2 ? -4 : -2;
    [...text].forEach((n, i) => [...digitRows[n]].forEach((row, y) => {
      for (let b = 0; b < 3; b++) if (Number(row) & (4 >> b)) r(x0 + i * 4 + b, 14 + y0 + y, 1, 1, p.num);
    }));
  }

  // Helmet
  const hx = side ? 1 : pose === 'plant' ? -1 : pose === 'cut' ? 2 : 0, hy = 3 + y0;
  r(-5 + hx, hy + 1, 10, 7, p.helmet); r(-4 + hx, hy, 8, 9, p.helmet); r(2 + hx, hy + 1, 3, 7, p.helmet2);
  if (dir === 'up') { r(-1 + hx, hy, 2, 9, p.stripe); r(-3 + hx, hy + 1, 2, 2, '#ffffff55'); }
  if (dir === 'down') { r(-1, hy, 2, 3, p.stripe); r(-3, hy + 4, 6, 4, p.skin); r(-3, hy + 4, 6, 1, '#15181f'); r(-4, hy + 6, 8, 1, '#5b6470'); r(-1, hy + 5, 1, 3, '#5b6470'); }
  if (side) { r(-4 + hx, hy + 2, 5, 1, p.stripe); r(3 + hx, hy + 4, 2, 3, p.skin); r(4 + hx, hy + 6, 4, 1, '#5b6470'); r(6 + hx, hy + 4, 1, 4, '#5b6470'); }
}

function outline(c) {
  const g = c.getContext('2d'), img = g.getImageData(0, 0, W, H), out = g.createImageData(W, H), a = img.data;
  out.data.set(a);
  const solid = (x, y) => x >= 0 && y >= 0 && x < W && y < H && a[(y * W + x) * 4 + 3] > 200;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (solid(x, y)) continue;
    if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) out.data.set([13, 15, 24, 255], (y * W + x) * 4);
  }
  g.putImageData(out, 0, 0);
}

export function sprite(kit, look) {
  const key = `${kit.id}|${look.dir}|${look.pose}|${look.frame}|${look.number}|${look.ball ? 1 : 0}|${look.big ? 1 : 0}`;
  let c = cache.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = W; c.height = H;
    paint(c.getContext('2d'), kit, look);
    outline(c);
    cache.set(key, c);
  }
  return c;
}
export const SPRITE = { W, H, CX, FOOT };

// How the returner looks at point u (0 to 1) of a move. Shared by the game and the menu.
export function moveLook(name, u, dir) {
  if (name === 'spin') {
    const q = Math.floor(u * 8) % 4; // two full turns
    return { dir: ['up', 'side', 'down', 'side'][q], flip: (q === 3) !== (dir < 0), pose: 'tuck', turn: 0, lift: 0 };
  }
  if (name === 'juke') return u < 0.22 ? { dir: 'up', pose: 'plant', flip: dir < 0, turn: -dir * 0.22, lift: 0 } : { dir: 'up', pose: 'cut', flip: dir < 0, turn: dir * 0.34 * Math.min(1, (1 - u) * 2.2), lift: 0 };
  if (name === 'stiff') return { dir: 'up', pose: 'stiff', frame: Math.floor(u * 7) % 6, flip: dir < 0, turn: dir * 0.1, lift: 0 };
  const h = Math.sin(Math.min(1, u) * Math.PI);
  return { dir: 'up', pose: 'leap', flip: false, turn: 0, lift: h * 24, grow: 1 + h * 0.18 };
}
