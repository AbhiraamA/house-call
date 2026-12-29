// Everything you see. Drawn small on one 2D canvas, then scaled up in whole
// pixels by the browser.
import { HALF, HANG, LAP, TIME, random } from './game.js';
import { SPRITE, moveLook, sprite } from './sprites.js';
import { TEAMS, mix } from './teams.js';

export const S = 6;             // drawn pixels per yard
const SIDE = 150;               // pixels of sideline and stands each side
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// The conditions change every 200 yards, then come around again
export const EVERY = 200;
const SKIES = [
  { name: 'Afternoon' },
  { name: 'Sunset', tint: '#ffd0a8' },
  { name: 'Night Game', tint: '#98a4ee', lights: true },
  { name: 'Rain', tint: '#b3c2d6', rain: true },
  { name: 'Snow', tint: '#d5e3f5', snow: true },
  { name: 'Fall', tint: '#ffe6c2', leaves: true },
  { name: 'Fog', tint: '#dfe6ea', fog: true },
  { name: 'Golden Helmet', tint: '#fff0c8', gold: true },
  { name: 'Handheld', retro: true },
  { name: 'Under the Lasers', tint: '#b79cff', lights: true, lasers: true },
];
const skyAt = (yards) => SKIES[Math.floor(yards / EVERY) % SKIES.length];

const spread = random(77), DROPS = Array.from({ length: 512 }, spread);

export function createView(canvas, font) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let vw = 320, vh = 480, team = TEAMS[4], sky = SKIES[0], before = SKIES[0], fade = 1;
  const cam = { x: 0, y: 60 };
  let shake = 0, bits = [], words = [], ghosts = [], t = 0, flash = 0, card = 9, cardText = '', cardNote = '', confetti = 0;

  // One lap of field: 0 to 100, then the end zone. kind 'start' is what's behind your own goal line.
  function paintField(snow, start) {
    const TOP = start ? 0 : LAP, BOTTOM = start ? -52 : 0, tone = team.color, seat = team.bright;
    const c = document.createElement('canvas');
    c.width = HALF * 2 * S + SIDE * 2; c.height = (TOP - BOTTOM) * S;
    const g = c.getContext('2d'), X = (x) => Math.round(SIDE + (x + HALF) * S), Y = (y) => Math.round((TOP - y) * S), rnd = random(snow ? 9 : 4);
    const r = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const white = '#eef4ee', field = HALF * 2 * S;
    r(0, 0, c.width, c.height, '#2c6e46');
    const write = (text, x, y, size, color) => {
      g.font = `${Math.round(size * 1.24)}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color;
      g.fillText(text, X(x), Y(y), field - 16);
    };
    const endzone = (y) => {
      r(X(-HALF), Y(y + 10), field, 10 * S, tone);
      for (let i = 0; i < 24; i++) r(X(-HALF) + i * 10, Y(y + 10), 5, 10 * S, mix(tone, '#ffffff', 0.05));
      write(team.place.toUpperCase(), 0.3, y + 4.6, 42, mix(tone, '#000000', 0.5)); write(team.place.toUpperCase(), 0, y + 5, 42, '#ffffff');
    };
    if (start) endzone(-10);
    else {
      for (let y = 0; y < 100; y += 5) r(X(-HALF), Y(y + 5), field, 5 * S, (y / 5) & 1 ? '#3b8f4e' : '#439a55');
      for (let i = 0; i < 5200; i++) r(X(-HALF) + rnd() * field, Y(100) + rnd() * 100 * S, 1, rnd() < 0.5 ? 1 : 2, rnd() < 0.5 ? '#4ea560' : '#358446');
      endzone(100);
      for (let y = 0; y <= 100; y += 5) r(X(-HALF), Y(y) - (y ? 1 : 3), field, y % 100 ? 1 : 3, white);
      for (let y = 1; y < 100; y++) if (y % 5) for (const x of [-HALF + 0.6, -4.2, 3.4, HALF - 1.4]) r(X(x), Y(y), 5, 1, white);
      for (let y = 10; y < 100; y += 10) for (const s of [-1, 1]) { r(X(s * (HALF - 5)) - 14, Y(y) - 1, 28, 1, '#3f9552'); write(String(y > 50 ? 100 - y : y), s * (HALF - 5), y + 0.2, 24, white); }
      g.globalAlpha = 0.92; write('HOUSE CALL', 0.2, 50, 26, '#0f1a2b'); write('HOUSE CALL', 0, 50.4, 26, mix(seat, '#ffffff', 0.35)); g.globalAlpha = 1;
    }
    for (const x of [-HALF - 1, HALF]) r(X(x), start ? Y(0) : 0, S, start ? 10 * S : c.height, white);
    if (snow) for (let i = 0; i < 2400; i++) r(X(-HALF - 3) + rnd() * (field + 36), rnd() * c.height, 2 + rnd() * 9, 1 + rnd() * 3, rnd() < 0.7 ? '#f4f9ff' : '#dbe8f5');

    // Sidelines, wall and stands, full of your fans
    const shirts = [seat, seat, seat, tone, team.trim, '#f2f1ea', '#22262f', mix(seat, '#ffffff', 0.4)], faces = ['#e0b48e', '#a86f4a', '#6b4229', '#c98f66'];
    const fan = (x, y) => { r(x, y + 2, 4, 3, shirts[Math.floor(rnd() * 8)]); r(x + 1, y, 2, 2, faces[Math.floor(rnd() * 4)]); };
    for (const s of [-1, 1]) {
      const at = (d, w) => (s > 0 ? X(HALF) + d : X(-HALF) - d - w);
      r(at(6, 28), 0, 28, c.height, snow ? '#e6eef7' : '#3a7c50');
      r(at(34, 6), 0, 6, c.height, '#141a28'); r(at(34, 2), 0, 2, c.height, seat);
      r(at(40, SIDE), 0, SIDE, c.height, '#232c44');
      for (let d = 44; d < SIDE; d += 7) for (let y = 0; y < c.height; y += 6) if (rnd() > 0.12) fan(at(d, 4), y);
      for (let d = 72; d < SIDE; d += 35) r(at(d - 1, 1), 0, 1, c.height, '#141a28');
      // Homemade signs
      for (let i = 0; i < (start ? 2 : 9); i++) {
        const text = ['20', 'GO 20', 'HOUSE CALL', 'TO THE HOUSE', 'RUN', 'LOUD'][Math.floor(rnd() * 6)], w = text.length * 7 + 8, x = at(50 + rnd() * 34, w), y = rnd() * (c.height - 20);
        r(x - 1, y - 1, w + 2, 15, '#141a28'); r(x, y, w, 13, '#f7f3e6');
        g.font = `16px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#20263c'; g.fillText(text, Math.round(x + w / 2), Math.round(y + 7), w - 4);
      }
    }
    if (start) {
      r(0, Y(-18), c.width, c.height, '#232c44'); r(0, Y(-18), c.width, 5, seat);
      for (let y = Y(-18) + 9; y < c.height; y += 7) for (let x = 0; x < c.width; x += 6) if (rnd() > 0.12) fan(x, y);
    }
    return c;
  }
  let fields = {};
  const field = (snow, start) => (fields[`${snow ? 1 : 0}${start ? 1 : 0}`] ??= paintField(snow, start));

  const px = (x) => Math.round(vw / 2 + (x - cam.x) * S + jx), py = (y) => Math.round(vh / 2 - (y - cam.y) * S + jy);
  let jx = 0, jy = 0, tickCount = 0;

  function shadow(x, y, w = 14, a = 0.3) {
    ctx.fillStyle = `rgb(8 14 24 / ${a})`;
    ctx.fillRect(px(x) - w / 2, py(y) - 2, w, 4); ctx.fillRect(px(x) - w / 2 + 2, py(y) - 3, w - 4, 6);
  }
  function put(img, x, y, { flip = false, turn = 0, lift = 0, alpha = 1, grow = 1 } = {}) {
    const { W, H, CX, FOOT } = SPRITE;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(px(x), py(y) - Math.round(lift));
    if (turn) { ctx.translate(0, -8); ctx.rotate(turn); ctx.translate(0, 8); }
    if (flip) ctx.scale(-1, 1);
    if (grow !== 1) ctx.scale(grow, grow);
    ctx.drawImage(img, -CX, -FOOT + (turn ? 6 : 0), W, H);
    ctx.restore();
  }
  const frame = (stride) => ((Math.floor(stride * 2.2) % 6) + 6) % 6;

  function drawMan(p, kit, faceDown, number) {
    const moving = Math.hypot(p.vx, p.vy) > 1 || p.state === 'block' || p.state === 'held';
    const look = { dir: faceDown ? 'down' : 'up', pose: moving ? 'run' : 'stand', frame: moving ? frame(p.stride) : 0, number, big: p.big };
    let flip = false;
    if (moving && Math.abs(p.vx) > Math.abs(p.vy) * 1.5) { look.dir = 'side'; flip = p.vx < 0; }
    else if (moving && Math.abs(p.vy) > 1) look.dir = p.vy < 0 ? 'down' : 'up';
    if (p.state === 'dive') {
      shadow(p.x, p.y, 20);
      put(sprite(kit, { ...look, dir: 'down', pose: 'up' }), p.x, p.y, { turn: Math.atan2(-p.vx, -p.vy) * -1 * -1, lift: Math.sin(Math.min(1, p.s * 2) * Math.PI) * 5 });
      return;
    }
    if (p.state === 'down') { const x = p.x + (p.shoved ?? 0) * 2.6 * (1 - (1 - Math.min(1, p.s * 3)) ** 2); shadow(x, p.y, 22, 0.2); put(sprite(kit, { ...look, dir: 'down', pose: 'up', frame: 0 }), x, p.y, { turn: (p.x * 7) % 2 > 0 ? 1.5 : -1.5 }); return; }
    if (p.state === 'fooled') { look.pose = 'stand'; look.dir = 'side'; flip = p.vx < 0; }
    shadow(p.x, p.y, p.big ? 18 : 14);
    put(sprite(kit, look), p.x, p.y, { flip, turn: p.state === 'fooled' ? (flip ? -0.35 : 0.35) : 0 });
  }

  function drawMe(g) {
    const m = g.me, kit = sky.gold ? team.gold : team.home;
    let look = { dir: 'up', pose: 'run', frame: frame(m.stride), number: 20, ball: g.phase !== 'kick' }, flip = false, turn = 0, lift = 0, grow = 1;
    if (g.phase === 'kick') {
      const left = g.kickAt + HANG - g.t;
      if (left < 0.45) look.pose = 'up';
      else if (Math.abs(m.vx) < 0.6) { look.pose = 'stand'; look.frame = 0; }
      else { look.dir = 'side'; flip = m.vx < 0; }
    } else if (g.phase === 'down') {
      turn = Math.min(1, g.t * 5) * 1.5 * (m.vx < 0 ? -1 : 1); look.pose = 'up';
    } else if (m.move) {
      const u = m.s / TIME[m.move], how = moveLook(m.move, u, m.dir);
      look = { ...look, frame: how.frame ?? 0, dir: how.dir, pose: how.pose };
      ({ flip, turn, lift } = how); grow = how.grow ?? 1;
    } else if (Math.abs(m.vx) > 6.2) { look.dir = 'side'; flip = m.vx < 0; }
    const img = sprite(kit, look), x = px(m.x), y = py(m.y);
    if (m.move && g.phase === 'run' && !g.ask && tickCount % 3 === 0) ghosts.push({ img, x: m.x, y: m.y, flip, turn, lift, grow, life: 0.24 });
    for (const q of ghosts) put(q.img, q.x, q.y, { ...q, alpha: q.life * 1.9 });
    shadow(m.x, m.y, lift > 4 ? 10 : 14, lift > 4 ? 0.22 : 0.32);
    // A ring so you never lose yourself in a crowd
    if (g.phase === 'run') { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x + 0.5, y + 0.5, 11, 5, 0, 0, Math.PI * 2); ctx.stroke(); }
    // Motion lines that show what the move does
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    if (m.move === 'spin') {
      const a = (m.s / TIME.spin) * Math.PI * 4 * m.dir;
      for (const [o, k] of [[0, 1], [Math.PI, 0.7]]) { ctx.globalAlpha = 0.85 * k; ctx.beginPath(); ctx.ellipse(x, y - 13, 17, 8, 0, a + o, a + o + 1.7 * m.dir, m.dir < 0); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    if (m.move === 'juke' && m.s > TIME.juke * 0.22) {
      ctx.globalAlpha = 0.8; ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 4; i++) { const w = 9 + (i % 2) * 7; ctx.fillRect(m.dir > 0 ? x - 14 - w : x + 14, y - 26 + i * 7, w, 2); }
      ctx.globalAlpha = 1;
    }
    if (m.move === 'stiff') { ctx.globalAlpha = 0.8; for (const o of [0, 5]) { ctx.beginPath(); ctx.arc(x + m.dir * (14 + o), y - 23, 7, m.dir > 0 ? -0.8 : Math.PI - 0.8, m.dir > 0 ? 0.8 : Math.PI + 0.8); ctx.stroke(); } ctx.globalAlpha = 1; }
    if (m.move === 'hurdle') { ctx.globalAlpha = 0.7; ctx.fillStyle = '#ffffff'; for (const d of [-9, 0, 9]) ctx.fillRect(x + d - 1, y - 2 - lift * 0.55, 2, Math.max(0, lift * 0.45)); ctx.globalAlpha = 1; }
    put(img, m.x, m.y, { flip, turn, lift, grow });
  }

  function drawBall(g) {
    const b = g.ball, left = g.kickAt + HANG - g.t, air = g.t > g.kickAt;
    if (air) {
      const k = 1 + Math.sin(t * 9) * 0.12, w = 13 * k;
      ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(px(b.tx) + 0.5, py(b.ty) + 0.5, w, w * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
      shadow(b.x, b.y, clamp(12 - b.h * 0.25, 5, 12), 0.35);
    }
    const size = 1 + b.h * 0.12, spin = air ? g.t * 13 : 0;
    ctx.save();
    ctx.translate(px(b.x), py(b.y) - Math.round(b.h * 2.6) - 3);
    ctx.rotate(spin);
    const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x * size, y * size, w * size, h * size); };
    r(-3, -4, 6, 8, '#0d0f18'); r(-2, -5, 4, 10, '#0d0f18'); r(-2, -3, 4, 6, '#a35a30'); r(-1, -4, 2, 8, '#a35a30'); r(-0.5, -2, 1, 4, '#ffffff');
    ctx.restore();
    if (!air) { ctx.fillStyle = '#ef7a34'; ctx.fillRect(px(b.x) - 2, py(b.y) + 1, 4, 2); }
    return left;
  }

  function posts(y) {
    const x = px(0), at = py(y), r = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + dx, at + dy, w, h); };
    r(-32, -50, 3, 50, '#f5cf47'); r(29, -50, 3, 50, '#f5cf47'); r(-32, -20, 64, 4, '#f5cf47'); r(-32, -17, 64, 1, '#b88a1e'); r(-33, -3, 5, 4, team.bright); r(28, -3, 5, 4, team.bright);
  }

  return {
    get size() { return [vw, vh]; },
    resize(w, h, scale) {
      vw = Math.ceil(w / scale); vh = Math.ceil(h / scale);
      canvas.width = vw; canvas.height = vh;
      canvas.style.width = `${vw * scale}px`; canvas.style.height = `${vh * scale}px`;
      ctx.imageSmoothingEnabled = false;
    },
    repaint() { fields = {}; },
    setTeam(next) { team = next; fields = {}; },
    reset() { sky = before = SKIES[0]; fade = 1; bits = []; words = []; ghosts = []; shake = 0; cam.y = 66; cam.x = 0; card = 9; confetti = 0; },

    // React to what just happened in the game
    event(e, g, quiet) {
      const dust = (x, y, n, color, v = 5) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; bits.push({ x, y, h: 1, vx: Math.cos(a) * v * Math.random(), vy: Math.sin(a) * v * 0.6 * Math.random(), vh: 4 + Math.random() * 9, life: 0.4 + Math.random() * 0.4, color: color[i % color.length], size: 1 + (i % 2) }); } };
      const grass = sky.snow ? ['#ffffff', '#dbe8f5'] : ['#5bb46c', '#2f7a43', '#c9b27c'];
      const say = (text, x, y, color = '#ffffff') => !quiet && words.push({ text, x, y, life: 0.9, color });
      if (e.type === 'kickoff' && !quiet) { card = 0; cardText = 'House Call'; cardNote = `${team.place}, number 20`; }
      if (e.type === 'boot') { shake = 3; dust(e.x, e.y, 14, grass); }
      if (e.type === 'catch') { shake = 2; dust(e.x, e.y, 8, grass); say('Go!', e.x, e.y + 5); }
      if (e.type === 'broke') { shake = 5; flash = 0.06; dust(e.x, e.y, 16, grass, 8); say('Broke it!', e.x, e.y + 4, '#ffe27a'); }
      if (e.type === 'shoved') { shake = 4; flash = 0.05; dust(e.x, e.y, 12, grass, 8); say('Stiff arm!', e.x, e.y + 4, '#ffe27a'); }
      if (e.type === 'cleared') { dust(e.x, e.y, 8, grass); flash = 0.04; say('Up and over!', e.x, e.y + 5, '#ffe27a'); }
      if (e.type === 'pancake') { shake = 2; dust(e.x, e.y, 10, grass); say('Pancake!', e.x, e.y + 4, '#7fd0ff'); }
      if (e.type === 'block') { dust(e.x, e.y, 4, grass); }
      if (e.type === 'juke' || e.type === 'spin' || e.type === 'hurdle' || e.type === 'stiff') dust(e.x, e.y, 7, grass, 6);
      if (e.type === 'tackled') { shake = e.big ? 10 : 7; flash = 0.08; dust(e.x, e.y, 24, grass, 10); }
      if (e.type === 'touchdown') { shake = 6; confetti = 2.6; say(e.number > 1 ? `Touchdown ${e.number}!` : 'Touchdown!', 0, e.y + 9, '#ffe27a'); }
      if (e.type === 'missed' && e.how !== 'run') say(e.how === 'juke' ? 'Juked him!' : 'Missed!', e.x, e.y + 3, '#ffe27a');
      if (e.type === 'land') dust(e.x, e.y, 12, grass, 6);
      if (e.type === 'alone') say('On your own now', e.x, e.y + 7);
    },

    draw(g, dt, quiet) {
      t += dt; card += dt; tickCount++;
      const m = g.me, now = g.practice ? SKIES[0] : skyAt(g.yards);
      if (now !== sky) {
        before = sky; sky = now; fade = 0; flash = 0.05;
        if (!quiet) { card = 0; cardText = now.name; cardNote = `${Math.floor(g.yards / EVERY) * EVERY} yards`; }
      }
      fade = Math.min(1, fade + dt / 1.6);
      // Camera: the kicker, then the ball, then you
      let ty, tx, k = 5;
      const ahead = (vh / S) * (vh > vw ? 0.16 : 0.27); // higher on phones, clear of the thumbs
      if (g.phase === 'kick') {
        const u = clamp((g.t - g.kickAt) / HANG, 0, 1);
        ty = g.t < g.kickAt ? 66 : 66 + (m.y + ahead - 66) * (1 - (1 - u) ** 1.5); tx = m.x * u * 0.7; k = 7;
      } else { ty = m.y + ahead; tx = m.x * 0.75; k = 9; }
      const room = Math.max(0, HALF + 5 - vw / S / 2);
      cam.x += (clamp(tx, -room, room) - cam.x) * (1 - Math.exp(-dt * k));
      cam.y += (ty - cam.y) * (1 - Math.exp(-dt * k));
      shake *= Math.exp(-dt * 8);
      jx = Math.round((Math.random() - 0.5) * shake); jy = Math.round((Math.random() - 0.5) * shake);

      ctx.fillStyle = '#232c44'; ctx.fillRect(0, 0, vw, vh);
      const reach = vh / S / 2 + 2, wide = HALF * 2 * S + SIDE * 2, tiles = [];
      if (cam.y - reach < 0) tiles.push([field(false, true), 0]);
      for (let n = Math.max(0, Math.floor((cam.y - reach) / LAP)); n * LAP < cam.y + reach; n++) tiles.push([field(!g.practice && !!skyAt(n * 100).snow, false), (n + 1) * LAP]);
      const loud = confetti > 0 || g.phase === 'kick' || fade < 1 || words.length > 0;
      for (const [f, y] of tiles) {
        ctx.drawImage(f, px(-HALF) - SIDE, py(y));
        // The crowd bounces when it's loud
        if (loud && Math.floor(t * 8) % 2) for (const [sx, dx] of [[0, px(-HALF) - SIDE], [wide - (SIDE - 42), px(HALF) + 42]]) ctx.drawImage(f, sx, 0, SIDE - 42, f.height, dx, py(y) - 1, SIDE - 42, f.height);
      }
      if (loud && Math.random() < 0.6) { ctx.fillStyle = '#ffffff'; const x = Math.random() < 0.5 ? px(-HALF) - 60 - Math.random() * 80 : px(HALF) + 60 + Math.random() * 80; ctx.fillRect(x, Math.random() * vh, 2, 2); }

      // A different opponent on every field
      const rival = (y) => { const i = Math.abs(Math.floor(y / LAP) * 7 + g.seed) % (TEAMS.length - 1), other = TEAMS.filter((o) => o !== team); return other[i].away; };
      const cast = [
        ...g.them.map((p) => ({ y: p.y, go: () => drawMan(p, rival(p.y), true, p.no) })),
        ...g.us.map((p) => ({ y: p.y, go: () => drawMan(p, team.home, false, p.no) })),
        { y: m.y, go: () => drawMe(g) },
        ...[0, 1].map((n) => (Math.floor(cam.y / LAP) + n) * LAP).map((y) => ({ y, go: () => posts(y || -10) })),
      ].sort((a, b) => b.y - a.y);
      for (const c of cast) if (Math.abs(c.y - cam.y) < vh / S / 2 + 12) c.go();

      // Turf flies off your heels, and streaks rush by at full speed
      if (g.phase === 'run' && !g.ask) {
        const fast = clamp((m.vy - 6) / 3, 0, 1);
        if (Math.random() < fast * 0.5) bits.push({ x: m.x + (Math.random() - 0.5), y: m.y - 0.3, h: 0, vx: (Math.random() - 0.5) * 3, vy: -2, vh: 5 + Math.random() * 4, life: 0.3, color: sky.snow ? '#ffffff' : ['#5bb46c', '#2f7a43'][tickCount % 2], size: 1 + (tickCount % 2) });
        ctx.fillStyle = `rgb(255 255 255 / ${0.2 * fast})`;
        for (let i = 0; i < 16; i++) { const y = (DROPS[i] * vh + t * (430 + DROPS[i + 60] * 260)) % (vh + 60) - 60; ctx.fillRect(px((i % 2 ? 1 : -1) * (HALF - DROPS[i + 30] * 9)), y, 1, 26 + DROPS[i + 90] * 30); }
      }

      for (const b of bits) {
        b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.h = Math.max(0, b.h + b.vh * dt); b.vh -= 30 * dt;
        ctx.fillStyle = b.color; ctx.fillRect(px(b.x), py(b.y) - Math.round(b.h * 4), b.size, b.size);
      }
      bits = bits.filter((b) => b.life > 0);
      for (const q of ghosts) q.life -= dt;
      ghosts = ghosts.filter((q) => q.life > 0);
      if (g.phase === 'kick') drawBall(g);

      // Weather and light, eased in when it changes
      const tint = (color, alpha) => { ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = color; ctx.fillRect(0, 0, vw, vh); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; };
      if (fade < 1 && before.tint) tint(before.tint, 1 - fade);
      if (sky.tint) tint(sky.tint, fade);
      const count = (n) => Math.floor((vw * vh / n) * fade);
      if (sky.lights) {
        const glow = ctx.createRadialGradient(px(m.x), py(m.y + 5), 10, px(m.x), py(m.y + 5), Math.max(vw, vh) * 0.55);
        glow.addColorStop(0, `rgb(255 244 205 / ${0.42 * fade})`); glow.addColorStop(1, 'rgb(255 244 205 / 0)');
        ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = glow; ctx.fillRect(0, 0, vw, vh); ctx.globalCompositeOperation = 'source-over';
      }
      if (sky.lasers) {
        ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) { ctx.strokeStyle = [`rgb(255 60 190 / ${0.3 * fade})`, `rgb(60 220 255 / ${0.3 * fade})`][i % 2]; const x = (i + 0.5) * vw / 6, a = Math.sin(t * 1.3 + i * 1.7) * vw * 0.5; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + a, vh); ctx.stroke(); }
        ctx.globalCompositeOperation = 'source-over';
      }
      if (sky.rain) { ctx.fillStyle = '#cfe0f2aa'; for (let i = 0; i < count(900); i++) { const x = DROPS[i % 512] * vw, y = (DROPS[(i * 7 + 3) % 512] * vh + t * (420 + (i % 5) * 40)) % vh; ctx.fillRect(x, y, 1, 6); } }
      if (sky.snow) { ctx.fillStyle = '#ffffff'; for (let i = 0; i < count(1100); i++) { const x = (DROPS[i % 512] * vw + Math.sin(t + i) * 9 + t * 12) % vw, y = (DROPS[(i * 7 + 3) % 512] * vh + t * (34 + (i % 4) * 14)) % vh; ctx.fillRect(x, y, 1 + (i % 2), 1 + (i % 2)); } }
      if (sky.leaves) for (let i = 0; i < count(2600); i++) { ctx.fillStyle = ['#d8642a', '#e9a13b', '#a8412a', '#c98724'][i % 4]; const x = (DROPS[i % 512] * vw + Math.sin(t * 1.4 + i) * 20 + t * 26) % vw, y = (DROPS[(i * 7 + 3) % 512] * vh + t * (28 + (i % 4) * 12)) % vh; ctx.fillRect(x, y, 3, 1 + Math.round(Math.abs(Math.sin(t * 4 + i)) * 2)); }
      if (sky.fog) for (let i = 0; i < 7; i++) { ctx.fillStyle = `rgb(232 238 242 / ${0.13 * fade})`; const h = vh * 0.2, y = ((DROPS[i] * vh * 1.4 + t * (5 + i * 2)) % (vh + h)) - h; ctx.fillRect(0, y, vw, h); ctx.fillRect(0, y + h * 0.25, vw, h * 0.5); }
      if (sky.gold && Math.random() < 0.7) bits.push({ x: m.x + (Math.random() - 0.5) * 2, y: m.y + Math.random() * 2, h: 2, vx: 0, vy: -3, vh: 3, life: 0.5, color: ['#ffe27a', '#ffffff'][tickCount % 2], size: 1 });
      if (sky.retro) {
        ctx.globalAlpha = fade; ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, vw, vh);
        ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#c9e08a'; ctx.fillRect(0, 0, vw, vh);
        ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgb(24 44 20 / .16)'; for (let y = 0; y < vh; y += 3) ctx.fillRect(0, y, vw, 1); ctx.globalAlpha = 1;
      }
      if (confetti > 0) {
        confetti -= dt;
        for (let i = 0; i < 90; i++) { ctx.fillStyle = [team.bright, '#ffffff', team.trim, mix(team.bright, '#ffffff', 0.4)][i % 4]; const y = (DROPS[i] * vh + (2.6 - confetti) * (90 + (i % 7) * 18)) % (vh + 20) - 10; ctx.fillRect((DROPS[i + 99] * vw + Math.sin(t * 4 + i) * 8) % vw, y, 3, Math.abs(Math.sin(t * 9 + i)) * 3 + 1); }
      }

      // Call-outs
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const w of words) {
        w.life -= dt; w.y += dt * 2.5;
        const size = w.life > 0.8 ? 22 : 16;
        ctx.font = `${Math.round(size * 1.24)}px ${font}`;
        const x = clamp(px(w.x), 50, vw - 50), y = py(w.y) - 20;
        ctx.fillStyle = '#0d0f18'; ctx.fillText(w.text, x + 1, y + 2); ctx.fillStyle = w.color; ctx.fillText(w.text, x, y);
      }
      words = words.filter((w) => w.life > 0);

      if (flash > 0) { flash -= dt; ctx.fillStyle = '#ffffff40'; ctx.fillRect(0, 0, vw, vh); }

      // Broadcast bars and title card for the kick
      const bars = g.phase === 'kick' && !quiet ? clamp(Math.min(g.t * 4, (g.kickAt + HANG - g.t) * 3), 0, 1) : 0;
      if (bars > 0) { const h = Math.round(vh * 0.075 * bars); ctx.fillStyle = '#0d0f18'; ctx.fillRect(0, 0, vw, h); ctx.fillRect(0, vh - h, vw, h); }
      if (card < 1.9) {
        const inn = 1 - (1 - clamp(card / 0.3, 0, 1)) ** 3, out = clamp((card - 1.5) / 0.35, 0, 1) ** 2, x = vw / 2 + (1 - inn) * -vw + out * vw, y = Math.round(vh * 0.27);
        if (g.phase === 'run') { // mid-return: words only, so nobody hides behind a banner
          ctx.font = `34px ${font}`; ctx.fillStyle = '#0d0f18'; ctx.fillText(cardText, x + 2, y + 1); ctx.fillStyle = '#ffffff'; ctx.fillText(cardText, x, y - 1);
          return;
        }
        ctx.fillStyle = '#0d0f18'; ctx.fillRect(x - vw / 2, y - 22, vw, 46); ctx.fillStyle = team.bright; ctx.fillRect(x - vw / 2, y - 22, vw, 3); ctx.fillRect(x - vw / 2, y + 21, vw, 3);
        ctx.font = `34px ${font}`; ctx.fillStyle = '#ffffff'; ctx.fillText(cardText, x, y - 3);
        ctx.font = `17px ${font}`; ctx.fillStyle = mix(team.bright, '#ffffff', 0.4); ctx.fillText(cardNote, x, y + 14);
      }
    },
  };
}
