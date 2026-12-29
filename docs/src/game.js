// The rules. No drawing and no page code in here, so it can be tested on its
// own and replayed exactly from a seed. Distances are yards, times are seconds.
// x runs sideline to sideline. y starts at 0 on your goal line and never stops:
// each field is 100 yards plus a 10-yard end zone, then the next one begins.

export const HALF = 20;          // half the width of the field
export const LAP = 110;          // one field and its end zone
export const HANG = 2.5;         // how long the kick is in the air
export const PACE = 1.4;         // how fast the game runs on screen; changes speed, not the rules
export const PIPS = 3;           // moves you can store
export const MOVES = ['juke', 'spin', 'hurdle', 'stiff'];
export const TIME = { spin: 0.52, juke: 0.36, hurdle: 0.66, stiff: 0.5 };
const REGEN = 2.0;               // seconds to earn one back
const BLOCKERS = 4, COVERAGE = 5, HELP_ENDS = 30; // plus the kicker; no blockers past your 30
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const len = Math.hypot;

export function random(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// How hard it is. level is hundreds of yards so far.
export function difficulty(level) {
  return {
    you: 8.7 + Math.min(1.3, level * 0.16),        // your top speed
    them: 5.3 + Math.min(4, level * 0.5),          // theirs
    read: Math.min(0.95, 0.3 + level * 0.12),      // how well they lead you
    grip: 12 + Math.min(22, level * 4),            // how sharply they change direction
    dive: Math.min(0.75, 0.25 + level * 0.08),     // how many leave their feet
    gap: Math.max(4.2, 14 - level * 1.7),          // yards between fresh tacklers
    flank: level < 0.6 ? 0.1 : Math.min(0.6, 0.18 + level * 0.07), // share off the sideline
    big: level < 1 ? 0.06 : Math.min(0.3, 0.06 + level * 0.05), // linemen: slow, but a spin won't beat them
  };
}

export function createGame(seed = 1, { practice = false } = {}) {
  const rnd = random(seed);
  let shirts = Math.floor(rnd() * 77);
  const player = (x, y, extra) => ({ x, y, vx: 0, vy: 0, state: 'run', s: 0, stride: rnd() * 4, no: 21 + ((shirts += 17) % 77), ...extra });
  const g = { seed, practice, phase: 'kick', t: 0, clock: 0, broken: 0, touchdowns: 0, them: [], us: [], events: [], over: false, ask: null, lesson: -1 };
  const emit = (type, data = {}) => g.events.push({ type, ...data });

  const land = practice ? 0 : (rnd() * 2 - 1) * 9;
  const m = g.me = { x: land + (rnd() < 0.5 ? -4 : 4), y: 2.5, vx: 0, vy: 0, stride: 0, pips: PIPS, charge: 0, move: null, s: 0, dir: 1, top: 0 };
  g.start = 3.5;
  g.kickAt = 1.9;
  g.ball = { x: 0, y: 65, h: 0, fx: 0, tx: land, ty: 3.5 };
  g.nextUp = 64 + rnd() * 5;
  if (practice) {
    g.phase = 'run'; m.x = 0; m.y = m.top = 8; m.vy = 5;
  } else {
    const first = difficulty(0);
    for (let i = 0; i < COVERAGE; i++) {
      const left = i < Math.ceil(COVERAGE / 2), slot = left ? i : i - Math.ceil(COVERAGE / 2), count = left ? Math.ceil(COVERAGE / 2) : Math.floor(COVERAGE / 2);
      const lane = (left ? -1 : 1) * (4 + (slot / Math.max(1, count - 1)) * (HALF - 6.5));
      g.them.push(player(lane, 64.6, { lane, sight: 7 + rnd() * 9, delay: rnd() * 0.35, slow: 0.88, diver: rnd() < first.dive, miss: rnd() * 2 - 1 }));
    }
    g.kicker = player(1.6, 72.5, { kicker: true, no: 3, lane: 0, sight: 10, delay: 1.1, slow: 0.72, miss: 0.8 });
    g.them.push(g.kicker);
    for (let i = 0; i < BLOCKERS; i++) g.us.push(player((i - 1.5) * 8.5, 42 - (i % 2) * 6, { state: 'set', job: null }));
    emit('kickoff');
  }

  const lap = () => Math.floor(m.top / LAP);
  Object.defineProperty(g, 'yards', { get: () => {
    if (g.phase === 'kick') return 0;
    const n = lap(), at = m.top - n * LAP;
    return n * 100 + clamp(Math.floor(at - (n ? 0 : g.start)), 0, at >= 100 ? 100 : 99);
  } });

  // Start a move. Each costs one pip.
  function move(name, ux) {
    if (m.move) return;
    if (m.pips < 1) { emit('empty'); return; }
    m.pips -= 1;
    m.move = name; m.s = 0;
    m.dir = name === 'stiff' ? threatSide() : Math.abs(ux) > 0.2 ? Math.sign(ux) : bestSide();
    emit(name, { x: m.x, y: m.y, dir: m.dir });
    if (name === 'juke') for (const p of g.them) {
      // Anyone close bites on the fake
      if (p.state === 'run' && len(p.x - m.x, p.y - m.y) < 5) { p.state = 'fooled'; p.s = 0; if (p.y > m.y - 0.5 && Math.abs(p.x - m.x) < 4) p.shot = 'juke'; }
    }
  }
  function bestSide() {
    let left = m.x < -HALF + 4 ? -9 : 0, right = m.x > HALF - 4 ? -9 : 0;
    for (const p of g.them) if (p.y > m.y - 1 && p.y < m.y + 8) { if (p.x < m.x) left -= 1; else right -= 1; }
    return left > right ? -1 : 1;
  }

  // Which arm to throw out: toward the closest man
  function threatSide() {
    let near = 1e9, side = 1;
    for (const p of g.them) {
      if (p.state !== 'run' || p.beaten) continue;
      const gap = len(p.x - m.x, p.y - m.y);
      if (gap < near) { near = gap; side = Math.sign(p.x - m.x) || 1; }
    }
    return side;
  }

  function runMe(dt, input, d) {
    const ux = clamp(input.x || 0, -1, 1), uy = clamp(input.y || 0, -1, 1);
    m.charge += dt / REGEN;
    if (m.charge >= 1) { m.charge = 0; if (m.pips < PIPS) { m.pips++; emit('pip'); } }
    if (m.pips >= PIPS) m.charge = 0;
    for (const name of MOVES) if (input[name]) move(name, ux);

    let tx = ux * 7.8, ty = d.you * (uy >= 0 ? 0.8 + 0.2 * uy - 0.16 * Math.abs(ux) : 0.8 + 0.95 * uy), grip = 16;
    if (m.move) {
      m.s += dt;
      const u = m.s / TIME[m.move];
      if (m.move === 'spin') { tx *= 0.75; ty = d.you * 0.8; }
      if (m.move === 'juke') { // plant one way, burst the other
        const burst = u > 0.2;
        tx = burst ? m.dir * 15 * (1.15 - u * 0.6) : -m.dir * 4; ty = d.you * 0.6; grip = 55;
      }
      if (m.move === 'hurdle') { tx *= 0.35; ty = d.you * 1.05; }
      if (m.move === 'stiff') ty = Math.max(ty, d.you * 0.9); // the one move that keeps your speed
      if (u >= 1) { if (m.move === 'hurdle') emit('land', { x: m.x, y: m.y }); m.move = null; m.s = 0; }
    }
    const k = 1 - Math.exp(-dt * grip);
    m.vx += (tx - m.vx) * k;
    m.vy += (ty - m.vy) * k;
    m.x = clamp(m.x + m.vx * dt, -HALF + 0.8, HALF - 0.8);
    const was = m.top;
    m.y = Math.max(0.5, m.y + m.vy * dt);
    m.top = Math.max(m.top, m.y);
    m.stride += dt * (1.2 + len(m.vx, m.vy) * 0.27);
    // Over the goal line: no stopping, just a breather
    if (!practice && Math.floor((was - 100) / LAP) < Math.floor((m.top - 100) / LAP)) {
      g.touchdowns++; m.pips = PIPS; m.charge = 0;
      for (const p of g.them) if (p.y < m.y + 13) p.beaten = true;
      emit('touchdown', { x: m.x, y: m.y, number: g.touchdowns });
    }
  }

  function runThem(dt, d) {
    const live = g.phase === 'run';
    for (const p of g.them) {
      p.s += dt;
      if (p.delay > 0) { p.delay -= dt; continue; }
      const dx = m.x - p.x, dy = m.y - p.y, gap = len(dx, dy);
      if (p.state === 'down') { if (p.s > 1.5 && m.top > 220 && gap > 3 && !p.beaten) { p.state = 'run'; p.s = 0; } continue; }
      if (p.state === 'held') continue; // the blocker moves both of them
      if (p.state === 'dive') {
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vx *= 1 - dt * 1.6; p.vy *= 1 - dt * 1.6;
        if (p.s > 0.5) { p.state = 'down'; p.s = 0; }
        continue;
      }
      if (p.state === 'fooled' || p.beaten) {
        p.vx *= 1 - dt * 5; p.vy *= 1 - dt * 5;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.s > 0.5 && !p.beaten) { p.state = 'run'; p.s = 0; }
        continue;
      }
      const speed = d.them * (p.big ? 0.78 : 1) * (p.slow ?? 1) * (live ? 1 : 1.75); // they sprint while the ball's in the air
      let gx, gy;
      if (!live || (p.lane !== undefined && gap > p.sight)) { gx = p.lane ?? p.x; gy = p.y - 10; }
      else {
        const eta = clamp(gap / (speed + 5), 0, 1.6) * d.read;
        gx = clamp(m.x + m.vx * eta + p.miss * (1 - d.read) * clamp(gap / 3, 0, 6), -HALF, HALF);
        gy = m.y + m.vy * eta;
      }
      const gl = len(gx - p.x, gy - p.y) || 1, turn = d.grip * dt;
      const cx = ((gx - p.x) / gl) * speed - p.vx, cy = ((gy - p.y) / gl) * speed - p.vy, cl = len(cx, cy) || 1;
      p.vx += (cx / cl) * Math.min(cl, turn); p.vy += (cy / cl) * Math.min(cl, turn);
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.stride += dt * (1 + len(p.vx, p.vy) * 0.27);
      if (live && p.diver && !p.big && gap < 3 && gap > 1.3 && p.s > 0.3 && p.y > m.y - 0.8) dive(p, d.read);
    }
    // Keep them from standing inside each other
    spread(g.them, 1.7, 0.18);
    g.them = g.them.filter((p) => p.y > m.y - 16);
  }
  function dive(p, read) {
    p.shot = 'dive';
    const lead = 0.22, lx = m.x - p.x + m.vx * lead * read, ly = m.y - p.y + m.vy * lead, ll = len(lx, ly) || 1;
    p.state = 'dive'; p.s = 0;
    p.vx = (lx / ll) * 9.6; p.vy = (ly / ll) * 9.6;
    emit('dive', { x: p.x, y: p.y });
  }
  function spread(list, room, force) {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (a.state !== 'run' || b.state !== 'run') continue;
      const dx = b.x - a.x || 0.1, dy = b.y - a.y, l = len(dx, dy) || 0.1;
      if (l < room) { const push = ((room - l) / l) * force; a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push; }
    }
  }

  function runUs(dt) {
    const alone = !practice && m.top > HELP_ENDS;
    if (alone && !g.alone) { g.alone = true; emit('alone', { x: m.x, y: m.y }); }
    for (const p of g.us) {
      p.s += dt;
      if (p.state === 'down') continue;
      if (p.state === 'block') {
        const q = p.job;
        p.stride += dt * 1.6;
        p.x += Math.sign(q.x - m.x || 1) * 1.2 * dt; p.y += 1.1 * dt;
        q.x = p.x + p.off.x; q.y = p.y + p.off.y;
        q.vx = q.vy = 0; q.stride += dt * 1.6;
        if (p.s > p.hold) {
          p.job = null;
          if (p.win) { q.state = 'down'; q.s = 0; p.state = 'run'; p.s = 0; emit('pancake', { x: q.x, y: q.y }); }
          else { q.state = 'run'; q.s = 0; p.state = 'down'; p.s = 0; }
        }
        continue;
      }
      if (g.phase === 'kick' && g.t < g.kickAt + 0.5) continue;
      p.state = 'run';
      if (alone) { // done: jog to a stop and watch you go
        p.vx *= 1 - dt * 2; p.vy += (1.5 - p.vy) * dt * 2.5;
        p.x += p.vx * dt; p.y += p.vy * dt; p.stride += dt * (0.4 + p.vy * 0.25);
        continue;
      }
      // Take the most dangerous free man
      let mark = null, worst = 1e9;
      for (const q of g.them) {
        if (q.state !== 'run' || q.y < m.y - 1) continue;
        const risk = len(q.x - m.x, q.y - m.y) + len(q.x - p.x, q.y - p.y) * 1.1;
        if (risk < worst && !g.us.some((o) => o !== p && o.mark === q)) { worst = risk; mark = q; }
      }
      p.mark = mark;
      let gx = m.x + (p.x > m.x ? 3 : -3), gy = m.y + 8;
      if (mark && worst < 46) {
        // Head for where he'll be, on the side nearer you
        const eta = clamp(len(mark.x - p.x, mark.y - p.y) / 12, 0, 1.2);
        gx = (mark.x + mark.vx * eta) * 0.94 + m.x * 0.06; gy = Math.max(m.y + 1.5, mark.y + mark.vy * eta - 0.8);
      }
      if (g.phase === 'kick') gy = Math.min(gy, 30);
      const l = len(gx - p.x, gy - p.y), k = 1 - Math.exp(-dt * 7), speed = 7.4;
      p.vx += ((l > 0.4 ? ((gx - p.x) / l) * speed : 0) - p.vx) * k;
      p.vy += ((l > 0.4 ? ((gy - p.y) / l) * speed : 0) - p.vy) * k;
      p.x = clamp(p.x + p.vx * dt, -HALF, HALF); p.y += p.vy * dt;
      p.stride += dt * (1 + len(p.vx, p.vy) * 0.27);
      for (const q of g.them) if (q.state === 'run' && !q.beaten && len(q.x - p.x, q.y - p.y) < 2.3) {
        p.state = 'block'; p.job = q; p.s = 0; p.mark = null;
        p.hold = 2.3 * (0.7 + rnd() * 0.6);
        p.win = rnd() < 0.6;
        p.off = { x: clamp(q.x - p.x, -1, 1), y: clamp(q.y - p.y, 0.6, 1.4) };
        q.state = 'held'; q.s = 0;
        emit('block', { x: q.x, y: q.y });
        break;
      }
    }
    spread(g.us, 2.8, 0.16);
    g.us = g.us.filter((p) => p.y > m.y - 16);
  }

  function fresh(d) {
    // New tacklers keep coming, but never inside an end zone
    while (g.nextUp < m.y + 46) {
      const at = g.nextUp % LAP;
      if (at > 93 || at < 12) { g.nextUp = Math.floor((g.nextUp + (at > 93 ? LAP : 0)) / LAP) * LAP + 12 + rnd() * 4; if (g.nextUp >= m.y + 46) break; }
      const flank = m.y > 40 && rnd() < d.flank, side = rnd() < 0.5 ? -1 : 1;
      g.them.push(player(flank ? side * (HALF + 3) : (rnd() * 2 - 1) * (HALF - 3), flank ? Math.max(g.nextUp - 18, m.y + 15) : g.nextUp,
        { big: !flank && rnd() < d.big, diver: rnd() < d.dive, miss: rnd() * 2 - 1, delay: 0 }));
      g.nextUp += d.gap * (0.7 + rnd() * 0.6);
    }
  }

  // A tackle is beaten when a man had a real shot at you (right in front of you, fooled
  // by a juke, or diving) and you got past him. Each shot counts once.
  function score() {
    for (const p of g.them) {
      if (p.state === 'held' || p.beaten) { p.shot = null; continue; }
      if (p.state === 'run' && !p.shot && p.y > m.y && len(p.x - m.x, p.y - m.y) < 2.2) p.shot = 'run';
      if (p.shot && p.y < m.y - 1) { g.broken++; emit('missed', { x: p.x, y: p.y, how: p.shot }); p.shot = null; }
    }
  }

  function contact() {
    for (const p of g.them) {
      if (p.state === 'held' || p.state === 'fooled' || p.state === 'down' || p.beaten) continue;
      const gap = len(p.x - m.x, (p.y - m.y) * 1.05);
      // A stiff arm reaches out and drops anyone beside or behind you, big or small, but not a diver or a man dead ahead
      if (m.move === 'stiff' && gap < 1.7 && p.state !== 'dive' && Math.abs(p.x - m.x) > (p.y - m.y) * 0.8) {
        m.dir = Math.sign(p.x - m.x) || m.dir;
        p.state = p.big ? 'fooled' : 'down'; p.s = 0; p.shot = null; g.broken++;
        p.vx = m.dir * 9; p.vy = m.vy * 0.4; p.shoved = m.dir;
        emit('shoved', { x: p.x, y: p.y });
        continue;
      }
      if (gap > (p.state === 'dive' ? 1.05 : p.big ? 1.3 : 0.95)) continue;
      if (m.move === 'hurdle' && m.s > 0.08 && m.s < 0.6 && p.state === 'dive') { if (!p.cleared) { p.cleared = true; p.shot = null; g.broken++; emit('cleared', { x: p.x, y: p.y }); } continue; }
      if (m.move === 'juke' && p.state !== 'dive') continue; // a fake can't stop a man already in the air
      if (m.move === 'spin' && !p.big && p.state !== 'dive') {
        p.state = 'down'; p.s = 0; p.shot = null; g.broken++;
        emit('broke', { x: p.x, y: p.y });
        continue;
      }
      if (practice) continue;
      g.phase = 'down'; g.t = 0;
      g.tackler = p; p.hit = true;
      m.move = null;
      emit('tackled', { x: m.x, y: m.y, big: !!p.big });
      return;
    }
  }

  // Practice: one tackler at a time, and the clock waits for the right move
  const LESSONS = [['juke', 4.6], ['spin', 3.6], ['hurdle', 4.2], ['stiff', 2.6]];
  g.rest = 1.1;
  function teach(dt) {
    if (g.pupil) {
      const p = g.pupil, [name, near] = LESSONS[g.lesson];
      if (name === 'stiff' && !p.asked) { // he closes in from the side, level with you
        p.y += (m.y + 0.7 - p.y) * Math.min(1, dt * 7);
        p.vx = Math.sign(m.x - p.x) * 7; p.vy = m.vy * 0.5; p.x += p.vx * dt;
      }
      const gap = len(p.x - m.x, p.y - m.y);
      if (!p.asked && p.y < m.y - 2) { g.pupil = null; g.lesson--; g.rest = 0.3; return; } // you ran past him, so try again
      if (!p.asked && gap < near) { p.asked = true; g.ask = name; if (name === 'hurdle') dive(p, 0.3); return; }
      if (p.asked && !m.move) { g.pupil = null; g.rest = 1.1; }
      return;
    }
    g.rest -= dt;
    if (g.rest > 0) return;
    if (++g.lesson >= LESSONS.length) { g.over = true; emit('ready'); return; }
    g.them = g.them.filter((p) => p.state === 'down');
    m.pips = PIPS;
    const name = LESSONS[g.lesson][0], side = m.x > 0 ? -1 : 1; // the last one comes in from the side
    g.pupil = player(name === 'stiff' ? m.x + side * 11 : m.x, m.y + (name === 'stiff' ? 8 : 17), { big: name === 'juke', miss: 0, delay: 0 });
    g.them.push(g.pupil);
  }

  g.step = (dt, input = {}) => {
    g.events = [];
    if (g.over) return g.events;
    if (g.ask) { // frozen until you do it
      if (!input[g.ask]) return g.events;
      g.ask = null;
    } else if (practice) input = { x: input.x, y: input.y };
    g.t += dt; g.clock += dt;
    const d = difficulty(practice ? 0 : g.yards / 100);

    if (g.phase === 'kick') {
      const b = g.ball, air = g.t - g.kickAt;
      if (air < 0) {
        const u = clamp((g.t - 1.05) / 0.85, 0, 1);
        g.kicker.x = 1.6 - u * 1.3; g.kicker.y = 72.5 - u * 6.6;
        g.kicker.stride += dt * (u > 0 ? 3 : 0);
        return g.events;
      }
      if (air - dt < 0) emit('boot', { x: b.x, y: b.y });
      const u = clamp(air / HANG, 0, 1);
      b.x = b.fx + (b.tx - b.fx) * u; b.y = 65 + (b.ty - 65) * u;
      b.h = Math.sin(u * Math.PI) * 24 + u * 1.6;
      runThem(dt, d); runUs(dt);
      const k = clamp((air - 0.4) / 1.6, 0, 1), was = m.x;
      m.x += (b.tx - m.x) * (1 - Math.exp(-dt * 3 * k)); m.y += (b.ty - m.y) * (1 - Math.exp(-dt * 3 * k));
      m.vx = (m.x - was) / dt;
      m.stride += dt * Math.min(2.5, Math.abs(m.vx) * 0.5);
      if (u >= 1) { g.phase = 'run'; g.t = 0; m.x = b.tx; m.y = m.top = b.ty; m.vx = 0; m.vy = 3; emit('catch', { x: m.x, y: m.y }); }
      return g.events;
    }
    if (g.phase === 'run') {
      runMe(dt, input, d);
      if (practice) teach(dt); else fresh(d);
      runUs(dt); runThem(dt, d); contact();
      if (g.phase === 'run') score();
      return g.events;
    }
    // Tackled
    const slide = Math.max(0, 1 - g.t * 2.2);
    m.x += m.vx * dt * slide * 0.6; m.y += m.vy * dt * slide * 0.6;
    g.tackler.x += (m.x - g.tackler.x) * dt * 6 * slide; g.tackler.y += (m.y + 0.4 - g.tackler.y) * dt * 6 * slide;
    for (const p of g.them) if (p !== g.tackler && p.state === 'run') { p.vx *= 1 - dt * 3; p.vy *= 1 - dt * 3; p.x += p.vx * dt; p.y += p.vy * dt; }
    if (g.t > 1.25) { g.over = true; emit('over', { yards: g.yards }); }
    return g.events;
  };
  // Jump to the moment before the catch
  g.skip = () => { while (g.phase === 'kick' && g.t < g.kickAt + HANG - 0.35) g.step(1 / 60); };
  return g;
}
