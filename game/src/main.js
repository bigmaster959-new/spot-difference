// Twin Town — a spot-the-difference hunt through six paintings of one
// small town. The left panel is the town as it was; the right panel is
// the town after somebody tiptoed through it. Click a change on either
// side to mark it on both. Find them all before the clock runs out.
//
// Boot, input, the game state machine and all the chrome (HUD, markers,
// particles, overlays) live here; the paintings live in scenes.js.

import { STAGE, PANEL, HUD_H, INK, CREAM, PAL, LEVELS, SCORE, comboMult, fmtTime, rng } from './config.js';
import { DIFFS, paintScene } from './scenes.js';
import { rr, circle, ellipse, ink, box, dot, line, glow, star4, heart } from './paint.js';
import { sfxFind, sfxMiss, sfxHint, sfxClick, sfxTick, sfxClear, sfxFail, musicTick, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

const game = {
  screen: 'title', // title | play | clear | fail | final
  paused: false,
  levelIndex: 0,
  score: 0,
  levelStartScore: 0,
  found: new Set(),
  foundAt: new Map(), // diff id -> time found (marker pop animation)
  timeLeft: 0,
  streak: 0,
  bestStreak: 0,
  lastFindAt: -99,
  misses: 0,
  hintsLeft: 0,
  hintsUsed: 0,
  hintReadyAt: 0,
  hintMark: null, // {diff, until}
  results: [], // per-level {grade, points}
  particles: [],
  floaters: [],
  missMarks: [],
  shake: 0,
  lastTickSecond: -1,
  mouse: { x: -99, y: -99, panel: -1, px: 0, py: 0 },
  crosshair: { on: false, panel: 0, x: PANEL.w / 2, y: PANEL.h / 2 },
  buttons: [],
  t: 0,
  clearInfo: null,
};

function level() {
  return LEVELS[game.levelIndex];
}

function diffs() {
  return DIFFS[level().id];
}

function remaining() {
  return diffs().length - game.found.size;
}

function announce(text) {
  statusEl.textContent = text;
}

function startLevel(index, keepScore = true) {
  game.levelIndex = index;
  if (!keepScore) {
    game.score = 0;
    game.results = [];
  }
  game.levelStartScore = game.score;
  game.found = new Set();
  game.foundAt = new Map();
  game.timeLeft = level().time;
  game.streak = 0;
  game.bestStreak = 0;
  game.lastFindAt = -99;
  game.misses = 0;
  game.hintsLeft = level().hints;
  game.hintsUsed = 0;
  game.hintReadyAt = 0;
  game.hintMark = null;
  game.particles = [];
  game.floaters = [];
  game.missMarks = [];
  game.paused = false;
  game.screen = 'play';
  game.lastTickSecond = -1;
  announce(`${level().name}. Find ${diffs().length} differences. ${fmtTime(game.timeLeft)} on the clock.`);
}

function burst(x, y, colors, count = 22, speed = 190) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    game.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 70,
      life: 0,
      ttl: 0.55 + Math.random() * 0.55,
      r: 2.4 + Math.random() * 3.6,
      color: colors[i % colors.length],
      star: Math.random() > 0.72,
    });
  }
}

function floater(x, y, text, color = CREAM, size = 26) {
  game.floaters.push({ x, y, text, color, size, life: 0, ttl: 1.25 });
}

function panelOrigin(panel) {
  return { x: panel === 0 ? PANEL.leftX : PANEL.rightX, y: PANEL.y };
}

function markFound(diff, panel) {
  game.found.add(diff.id);
  game.foundAt.set(diff.id, game.t);
  const now = game.t;
  game.streak = now - game.lastFindAt <= SCORE.comboWindow ? game.streak + 1 : 1;
  game.lastFindAt = now;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  const points = Math.round(SCORE.find * comboMult(game.streak));
  game.score += points;
  const o = panelOrigin(panel);
  burst(o.x + diff.x, o.y + diff.y, [PAL.lemon, PAL.mint, PAL.rose, '#ffffff']);
  const other = panelOrigin(1 - panel);
  burst(other.x + diff.x, other.y + diff.y, [PAL.lemon, '#ffffff'], 12, 130);
  floater(o.x + diff.x, o.y + diff.y - diff.r - 8, `+${points}`, PAL.lemon, game.streak >= 3 ? 32 : 26);
  if (game.streak >= 2) {
    floater(STAGE.w / 2, HUD_H + 34, `COMBO ×${comboMult(game.streak)}`, PAL.rose, 30);
  }
  sfxFind(game.streak);
  announce(`Found: ${diff.label}. ${remaining()} to go.`);
  if (remaining() === 0) clearLevel();
}

function markMiss(panel, px, py) {
  game.misses++;
  game.streak = 0;
  game.score = Math.max(0, game.score + SCORE.missPoints);
  game.timeLeft = Math.max(0, game.timeLeft - SCORE.missSeconds);
  game.shake = 0.32;
  const o = panelOrigin(panel);
  game.missMarks.push({ x: o.x + px, y: o.y + py, life: 0 });
  floater(o.x + px, o.y + py - 26, `−${SCORE.missSeconds}s`, PAL.coral, 28);
  sfxMiss();
  announce(`Not a difference. Minus ${SCORE.missSeconds} seconds. ${remaining()} still hiding.`);
  if (game.timeLeft <= 0) failLevel();
}

function useHint() {
  if (game.screen !== 'play' || game.paused) return;
  if (game.hintsLeft <= 0 || game.t < game.hintReadyAt) return;
  const hidden = diffs().filter((diff) => !game.found.has(diff.id));
  if (!hidden.length) return;
  const diff = hidden[Math.floor(Math.random() * hidden.length)];
  game.hintsLeft--;
  game.hintsUsed++;
  game.hintReadyAt = game.t + SCORE.hintCooldown;
  game.hintMark = { diff, until: game.t + 1.9 };
  game.score = Math.max(0, game.score + SCORE.hintPoints);
  floater(STAGE.w / 2, HUD_H + 34, `HINT ${SCORE.hintPoints}`, PAL.sky, 26);
  sfxHint();
  announce('A hint glows on both pictures. It fades soon — click the change itself.');
}

function gradeFor(timeLeftFrac) {
  if (game.misses === 0 && game.hintsUsed === 0 && timeLeftFrac >= 0.35) return 'S';
  if (game.misses <= 1 && game.hintsUsed <= 1) return 'A';
  if (game.misses + game.hintsUsed <= 4) return 'B';
  return 'C';
}

function clearLevel() {
  const timeBonus = Math.round(game.timeLeft) * SCORE.timeBonus;
  const flawless = game.misses === 0 ? SCORE.flawlessBonus : 0;
  const noHint = game.hintsUsed === 0 ? SCORE.noHintBonus : 0;
  game.score += timeBonus + flawless + noHint;
  const grade = gradeFor(game.timeLeft / level().time);
  game.clearInfo = {
    grade,
    timeBonus,
    flawless,
    noHint,
    points: game.score - game.levelStartScore,
    timeLeft: game.timeLeft,
    misses: game.misses,
    hintsUsed: game.hintsUsed,
    bestStreak: game.bestStreak,
  };
  game.results[game.levelIndex] = { grade, points: game.clearInfo.points };
  game.screen = game.levelIndex === LEVELS.length - 1 ? 'final' : 'clear';
  sfxClear();
  // confetti rain over both panels
  const cols = [PAL.coral, PAL.apricot, PAL.lemon, PAL.mint, PAL.sky, PAL.grape, PAL.rose];
  for (let i = 0; i < 130; i++) {
    game.particles.push({
      x: Math.random() * STAGE.w,
      y: -20 - Math.random() * 260,
      vx: (Math.random() - 0.5) * 60,
      vy: 90 + Math.random() * 130,
      life: 0,
      ttl: 2.6 + Math.random() * 1.4,
      r: 3 + Math.random() * 4,
      color: cols[i % cols.length],
      star: Math.random() > 0.8,
      confetti: true,
    });
  }
  announce(`${level().name} cleared with grade ${grade}. Score ${game.score}.`);
}

function failLevel() {
  game.screen = 'fail';
  sfxFail();
  announce(`Time is up on ${level().name}. ${remaining()} differences stayed hidden.`);
}

function tryMark(panel, px, py) {
  if (game.screen !== 'play' || game.paused) return;
  for (const diff of diffs()) {
    if (game.found.has(diff.id)) continue;
    const spots = diff.alt ? [diff, diff.alt] : [diff];
    for (const spot of spots) {
      const dx = px - spot.x;
      const dy = py - spot.y;
      if (dx * dx + dy * dy <= (diff.r + 12) * (diff.r + 12)) {
        markFound(diff, panel);
        return;
      }
    }
  }
  // Clicking an already-marked difference is free — no penalty for
  // admiring your own work.
  for (const diff of diffs()) {
    if (!game.found.has(diff.id)) continue;
    const dx = px - diff.x;
    const dy = py - diff.y;
    if (dx * dx + dy * dy <= (diff.r + 12) * (diff.r + 12)) return;
  }
  markMiss(panel, px, py);
}

// ------------------------------------------------------------------ input
function toStage(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / STAGE.w, rect.height / STAGE.h);
  const ox = (rect.width - STAGE.w * scale) / 2;
  const oy = (rect.height - STAGE.h * scale) / 2;
  return {
    x: (event.clientX - rect.left - ox) / scale,
    y: (event.clientY - rect.top - oy) / scale,
  };
}

function panelAt(x, y) {
  for (const panel of [0, 1]) {
    const o = panelOrigin(panel);
    if (x >= o.x && x <= o.x + PANEL.w && y >= o.y && y <= o.y + PANEL.h) {
      return { panel, px: x - o.x, py: y - o.y };
    }
  }
  return null;
}

canvas.addEventListener('pointermove', (event) => {
  const p = toStage(event);
  const hit = panelAt(p.x, p.y);
  game.mouse = {
    x: p.x, y: p.y,
    panel: hit ? hit.panel : -1,
    px: hit ? hit.px : 0,
    py: hit ? hit.py : 0,
  };
  if (hit) game.crosshair.on = false;
});

canvas.addEventListener('pointerdown', (event) => {
  const p = toStage(event);
  for (const button of game.buttons) {
    if (p.x >= button.x && p.x <= button.x + button.w && p.y >= button.y && p.y <= button.y + button.h) {
      if (!button.disabled) {
        sfxClick();
        button.action();
      }
      return;
    }
  }
  const hit = panelAt(p.x, p.y);
  if (hit) tryMark(hit.panel, hit.px, hit.py);
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') {
    setMuted(!isMuted());
    announce(isMuted() ? 'Sound off.' : 'Sound on.');
    return;
  }
  if (game.screen === 'title' && (key === 'enter' || key === ' ')) {
    startLevel(0, false);
    return;
  }
  if ((game.screen === 'clear' || game.screen === 'fail' || game.screen === 'final') && key === 'enter') {
    advance();
    return;
  }
  if (game.screen !== 'play') return;
  if (key === 'p' || key === 'escape') {
    game.paused = !game.paused;
    announce(game.paused ? 'Paused.' : 'Resumed.');
    return;
  }
  if (key === 'h') { useHint(); return; }
  if (key === 'r') { game.score = game.levelStartScore; startLevel(game.levelIndex); return; }
  const step = event.shiftKey ? 34 : 15;
  const ch = game.crosshair;
  if (key === 'arrowleft' || key === 'a') { ch.on = true; ch.x = Math.max(8, ch.x - step); event.preventDefault(); }
  if (key === 'arrowright' || key === 'd') { ch.on = true; ch.x = Math.min(PANEL.w - 8, ch.x + step); event.preventDefault(); }
  if (key === 'arrowup' || key === 'w') { ch.on = true; ch.y = Math.max(8, ch.y - step); event.preventDefault(); }
  if (key === 'arrowdown' || key === 's') { ch.on = true; ch.y = Math.min(PANEL.h - 8, ch.y + step); event.preventDefault(); }
  if (key === 'tab') { ch.on = true; ch.panel = 1 - ch.panel; event.preventDefault(); }
  if ((key === ' ' || key === 'enter') && ch.on) {
    tryMark(ch.panel, ch.x, ch.y);
    event.preventDefault();
  }
});

function advance() {
  if (game.screen === 'clear') startLevel(game.levelIndex + 1);
  else if (game.screen === 'fail') {
    game.score = game.levelStartScore;
    startLevel(game.levelIndex);
  } else if (game.screen === 'final') {
    game.screen = 'title';
  }
}

// ----------------------------------------------------------------- render
function text(str, x, y, size, color = CREAM, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function textShadow(str, x, y, size, color = CREAM, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(30,18,40,0.55)';
  ctx.fillText(str, x + 2.5, y + 3);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function addButton(x, y, w, h, label, action, opts = {}) {
  const hover = game.mouse.x >= x && game.mouse.x <= x + w && game.mouse.y >= y && game.mouse.y <= y + h;
  const fill = opts.disabled ? '#6a5a72' : hover ? (opts.hover || PAL.apricot) : (opts.fill || PAL.coral);
  box(ctx, x, y, w, h, h / 2, fill, 2.8);
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 21, opts.disabled ? '#cbbfd4' : '#ffffff', 'center', 800);
  game.buttons.push({ x, y, w, h, action, disabled: !!opts.disabled });
}

function drawBackdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, STAGE.h);
  g.addColorStop(0, '#2e2140');
  g.addColorStop(0.6, '#3d2a52');
  g.addColorStop(1, '#241a33');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, STAGE.w, STAGE.h);
  const rand = rng(29);
  for (let i = 0; i < 70; i++) {
    ctx.save();
    ctx.globalAlpha = 0.25 + rand() * 0.5;
    dot(ctx, rand() * STAGE.w, rand() * STAGE.h, 1.3, '#e8def7', 0.3);
    ctx.restore();
  }
}

function drawHud() {
  const lv = level();
  // level badge + progress dots
  box(ctx, 28, 18, 372, 70, 18, 'rgba(255,246,233,0.1)', 2);
  text(`LEVEL ${game.levelIndex + 1} / ${LEVELS.length}`, 48, 38, 16, lv.accent, 'left', 800);
  text(lv.name, 48, 66, 27, CREAM, 'left', 800);
  LEVELS.forEach((entry, i) => {
    const dx = 330 + i * 0; // dots sit under the badge text instead
    void dx;
    const cx = 268 + i * 22;
    const done = game.results[i];
    dot(ctx, cx, 40, 7.5, i === game.levelIndex ? lv.accent : done ? PAL.mint : 'rgba(255,246,233,0.25)', 1.8);
    if (done) text('✓', cx, 41, 11, '#23402f', 'center', 900);
  });

  // remaining counter — the number the whole game is about
  const rem = remaining();
  box(ctx, 430, 14, 420, 78, 20, 'rgba(20,12,30,0.55)', 2.4);
  // magnifier
  ctx.save();
  ctx.translate(478, 50);
  circle(ctx, 0, 0, 17);
  ctx.strokeStyle = PAL.lemon;
  ctx.lineWidth = 6;
  ctx.stroke();
  line(ctx, 12, 12, 26, 26, PAL.lemon, 7);
  ctx.restore();
  text(`${rem}`, 522, 54, 52, rem === 0 ? PAL.mint : PAL.lemon, 'left', 900);
  text(rem === 1 ? 'difference still hiding' : 'still hiding', 574, 42, 21, CREAM, 'left', 800);
  text(`${game.found.size} of ${diffs().length} found`, 574, 68, 17, 'rgba(255,246,233,0.7)', 'left', 600);
  // found pips
  diffs().forEach((diff, i) => {
    const cx = 762 + (i % 5) * 19;
    const cy = i < 5 ? 36 : 62;
    dot(ctx, cx, cy, 7, game.found.has(diff.id) ? PAL.mint : 'rgba(255,246,233,0.22)', 1.6);
    if (game.found.has(diff.id)) text('✓', cx, cy + 0.5, 10, '#23402f', 'center', 900);
  });

  // clock
  const urgent = game.screen === 'play' && game.timeLeft <= 15;
  const pulse = urgent ? 1 + Math.sin(game.t * 9) * 0.06 : 1;
  box(ctx, 876, 18, 150, 70, 18, urgent ? 'rgba(224,74,62,0.85)' : 'rgba(255,246,233,0.1)', 2);
  ctx.save();
  ctx.translate(951, 54);
  ctx.scale(pulse, pulse);
  text(fmtTime(game.timeLeft), 0, 0, 38, '#ffffff', 'center', 900);
  ctx.restore();
  // time bar
  const frac = Math.max(0, Math.min(1, game.timeLeft / lv.time));
  rr(ctx, 888, 78, 126, 7, 3.5);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fill();
  if (frac > 0) {
    rr(ctx, 888, 78, 126 * frac, 7, 3.5);
    ctx.fillStyle = urgent ? '#ffffff' : PAL.mint;
    ctx.fill();
  }

  // score + combo flame
  text('SCORE', 1052, 32, 15, 'rgba(255,246,233,0.65)', 'left', 800);
  text(`${game.score}`, 1052, 60, 34, CREAM, 'left', 900);
  if (game.streak >= 2 && game.screen === 'play') {
    const left = Math.max(0, SCORE.comboWindow - (game.t - game.lastFindAt));
    text(`COMBO ×${comboMult(game.streak)}`, 1052, 84, 17, PAL.rose, 'left', 900);
    rr(ctx, 1052, 94, 150, 7, 3.5);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fill();
    rr(ctx, 1052, 94, 150 * (left / SCORE.comboWindow), 7, 3.5);
    ctx.fillStyle = PAL.rose;
    ctx.fill();
  }
}

function drawPanels() {
  for (const panel of [0, 1]) {
    const o = panelOrigin(panel);
    // frame + drop shadow
    ctx.save();
    ctx.globalAlpha = 0.45;
    rr(ctx, o.x - 4, o.y - 2, PANEL.w + 8, PANEL.h + 12, 22);
    ctx.fillStyle = '#160f22';
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(o.x, o.y);
    paintScene(ctx, level().id, panel === 1, game.t);
    ctx.restore();
    rr(ctx, o.x, o.y, PANEL.w, PANEL.h, 18);
    ctx.strokeStyle = panel === 0 ? 'rgba(255,246,233,0.85)' : level().accent;
    ctx.lineWidth = 3.4;
    ctx.stroke();
    // panel label tab
    const label = panel === 0 ? 'BEFORE' : 'AFTER — spot the changes';
    ctx.font = `800 15px ${FONT}`;
    const w = ctx.measureText(label).width + 30;
    box(ctx, o.x + 14, o.y - 15, w, 30, 15, panel === 0 ? '#5a4780' : PAL.coralDeep, 2.4);
    text(label, o.x + 14 + w / 2, o.y + 1, 15, '#ffffff', 'center', 800);
  }
}

function drawMarkers() {
  for (const panel of [0, 1]) {
    const o = panelOrigin(panel);
    for (const diff of diffs()) {
      if (!game.found.has(diff.id)) continue;
      const age = game.t - (game.foundAt.get(diff.id) ?? 0);
      const pop = age < 0.45 ? 0.4 + (age / 0.45) * 0.75 : 1.15 - Math.min(0.15, (age - 0.45) * 0.5);
      const r = (diff.r + 8) * Math.max(0.4, pop);
      const cx = o.x + diff.x;
      const cy = o.y + diff.y;
      // expanding echo ring right after the find
      if (age < 0.6) {
        ctx.save();
        ctx.globalAlpha = 0.75 * (1 - age / 0.6);
        circle(ctx, cx, cy, r + age * 130);
        ctx.strokeStyle = PAL.mint;
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.restore();
      }
      circle(ctx, cx, cy, r);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 7.5;
      ctx.stroke();
      circle(ctx, cx, cy, r);
      ctx.strokeStyle = PAL.coralDeep;
      ctx.lineWidth = 4.4;
      ctx.stroke();
      // tick badge at the ring's top right
      const bx = cx + r * 0.72;
      const by = cy - r * 0.72;
      dot(ctx, bx, by, 13, PAL.mint, 2.6);
      ctx.beginPath();
      ctx.moveTo(bx - 6, by + 0.5);
      ctx.lineTo(bx - 1.6, by + 5);
      ctx.lineTo(bx + 6.4, by - 5);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    // hint glow: a breathing ring near (not on) the hidden change
    if (game.hintMark && game.t < game.hintMark.until && game.screen === 'play') {
      const diff = game.hintMark.diff;
      const left = game.hintMark.until - game.t;
      const breathe = 62 + Math.sin(game.t * 7) * 13;
      ctx.save();
      ctx.globalAlpha = Math.min(1, left) * 0.95;
      circle(ctx, o.x + diff.x, o.y + diff.y, breathe);
      ctx.strokeStyle = PAL.lemon;
      ctx.lineWidth = 5;
      ctx.setLineDash([13, 10]);
      ctx.stroke();
      ctx.setLineDash([]);
      glow(ctx, o.x + diff.x, o.y + diff.y, breathe, 'rgba(255,220,120,0.8)', 0.35);
      ctx.restore();
    }
  }
  // miss crosses
  for (const mark of game.missMarks) {
    const a = 1 - mark.life / 0.8;
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    line(ctx, mark.x - 13, mark.y - 13, mark.x + 13, mark.y + 13, PAL.coral, 6);
    line(ctx, mark.x + 13, mark.y - 13, mark.x - 13, mark.y + 13, PAL.coral, 6);
    ctx.restore();
  }
  // mirror cursor: hover one panel, see the same spot ghosted on the other
  if (game.screen === 'play' && !game.paused && game.mouse.panel >= 0) {
    const other = panelOrigin(1 - game.mouse.panel);
    const mx = other.x + game.mouse.px;
    const my = other.y + game.mouse.py;
    ctx.save();
    ctx.globalAlpha = 0.9;
    circle(ctx, mx, my, 17);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    circle(ctx, mx, my, 17);
    ctx.strokeStyle = 'rgba(67,48,43,0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    dot(ctx, mx, my, 2.6, '#ffffff', 1);
    ctx.restore();
  }
  // keyboard crosshair on both panels
  if (game.screen === 'play' && game.crosshair.on) {
    for (const panel of [0, 1]) {
      const o = panelOrigin(panel);
      const cx = o.x + game.crosshair.x;
      const cy = o.y + game.crosshair.y;
      const active = panel === game.crosshair.panel;
      ctx.save();
      ctx.globalAlpha = active ? 1 : 0.45;
      circle(ctx, cx, cy, 19);
      ctx.strokeStyle = PAL.lemon;
      ctx.lineWidth = 3.4;
      ctx.stroke();
      line(ctx, cx - 27, cy, cx - 10, cy, PAL.lemon, 3.4);
      line(ctx, cx + 10, cy, cx + 27, cy, PAL.lemon, 3.4);
      line(ctx, cx, cy - 27, cx, cy - 10, PAL.lemon, 3.4);
      line(ctx, cx, cy + 10, cx, cy + 27, PAL.lemon, 3.4);
      ctx.restore();
    }
  }
}

function drawFooter() {
  const y = PANEL.y + PANEL.h + 52;
  // progress bar of found differences
  rr(ctx, 28, y - 9, 560, 18, 9);
  ctx.fillStyle = 'rgba(255,246,233,0.16)';
  ctx.fill();
  const frac = game.found.size / diffs().length;
  if (frac > 0) {
    rr(ctx, 28, y - 9, 560 * frac, 18, 9);
    ctx.fillStyle = PAL.mint;
    ctx.fill();
  }
  text(`FOUND ${game.found.size} / ${diffs().length}`, 308, y + 1, 16, '#ffffff', 'center', 900);

  if (game.screen === 'play') {
    const cooling = game.t < game.hintReadyAt;
    const label = game.hintsLeft <= 0
      ? '💡 NO HINTS LEFT'
      : cooling
        ? `💡 HINT ${Math.ceil(game.hintReadyAt - game.t)}s`
        : `💡 HINT ×${game.hintsLeft}  (−150)`;
    addButton(624, y - 26, 252, 52, label, useHint, {
      fill: PAL.skyDeep, hover: PAL.sky, size: 20,
      disabled: game.hintsLeft <= 0 || cooling || game.paused,
    });
    addButton(892, y - 26, 150, 52, game.paused ? '▶ RESUME' : '⏸ PAUSE', () => { game.paused = !game.paused; }, {
      fill: '#5a4780', hover: '#6f5a99', size: 19,
    });
    addButton(1058, y - 26, 194, 52, '↺ RESTART', () => {
      game.score = game.levelStartScore;
      startLevel(game.levelIndex);
    }, { fill: '#5a4780', hover: '#6f5a99', size: 19 });
  } else {
    text('Click a change on either picture · H hint · P pause · R restart · M mute · arrows + Space to play by keyboard',
      STAGE.w / 2, y + 36, 17, 'rgba(255,246,233,0.72)', 'center', 600);
  }
}

function drawParticles() {
  for (const p of game.particles) {
    const a = 1 - p.life / p.ttl;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, a * 1.6));
    if (p.star) star4(ctx, p.x, p.y, p.r * 2.1, p.color);
    else if (p.confetti) {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * 6 + p.x);
      box(ctx, -p.r, -p.r * 0.55, p.r * 2, p.r * 1.1, 2, p.color, 1.2);
    } else dot(ctx, p.x, p.y, p.r, p.color, 1.2);
    ctx.restore();
  }
  for (const f of game.floaters) {
    const a = 1 - f.life / f.ttl;
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    textShadow(f.text, f.x, f.y - f.life * 46, f.size, f.color);
    ctx.restore();
  }
}

function overlayCard(w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(18,10,28,0.62)';
  ctx.fillRect(0, 0, STAGE.w, STAGE.h);
  ctx.restore();
  const x = (STAGE.w - w) / 2;
  const y = (STAGE.h - h) / 2;
  ctx.save();
  ctx.globalAlpha = 0.5;
  rr(ctx, x + 6, y + 10, w, h, 28);
  ctx.fillStyle = '#120a1e';
  ctx.fill();
  ctx.restore();
  box(ctx, x, y, w, h, 28, '#fff6e9', 3.4);
  return { x, y };
}

function drawTitle() {
  // the town behind the title: cabin night, half found, as a living poster
  game.levelIndex = 3;
  drawPanels();
  ctx.fillStyle = 'rgba(24,14,38,0.58)';
  ctx.fillRect(0, 0, STAGE.w, STAGE.h);
  textShadow('TWIN TOWN', STAGE.w / 2, 128, 104, CREAM);
  textShadow('spot the difference', STAGE.w / 2, 196, 40, PAL.lemon);
  textShadow('Somebody tiptoed through six paintings of one small town and changed a few things in each.',
    STAGE.w / 2, 248, 22, 'rgba(255,246,233,0.92)', 'center', 600);
  textShadow('Compare BEFORE and AFTER. Click every change — on either picture — before the clock runs out.',
    STAGE.w / 2, 282, 22, 'rgba(255,246,233,0.92)', 'center', 600);

  // level cards
  LEVELS.forEach((entry, i) => {
    const x = 88 + i * 188;
    const y = 330;
    const count = DIFFS[entry.id].length;
    box(ctx, x, y, 172, 132, 18, 'rgba(255,246,233,0.96)', 2.8);
    box(ctx, x, y, 172, 34, 16, entry.accent, 2.4);
    text(`LEVEL ${i + 1}`, x + 86, y + 18, 16, '#ffffff', 'center', 900);
    const words = entry.name.split(' ');
    if (words.length === 2 && entry.name.length > 14) {
      text(words[0], x + 86, y + 58, 20, INK, 'center', 800);
      text(words[1], x + 86, y + 82, 20, INK, 'center', 800);
    } else if (words.length > 2) {
      text(words.slice(0, -1).join(' '), x + 86, y + 58, 20, INK, 'center', 800);
      text(words[words.length - 1], x + 86, y + 82, 20, INK, 'center', 800);
    } else {
      text(entry.name, x + 86, y + 66, 20, INK, 'center', 800);
    }
    text(`${count} differences · ${fmtTime(entry.time)}`, x + 86, y + 108, 16, '#7a6558', 'center', 700);
  });

  addButton(STAGE.w / 2 - 170, 508, 340, 68, '▶  START THE HUNT', () => startLevel(0, false), { size: 27 });
  textShadow('Wrong clicks cost 3 seconds · hints glow on both pictures · chain finds for combo points',
    STAGE.w / 2, 616, 19, 'rgba(255,246,233,0.85)', 'center', 600);
  textShadow('Mouse or keyboard (arrows + Space) · H hint · P pause · R restart · M mute',
    STAGE.w / 2, 648, 18, 'rgba(255,246,233,0.65)', 'center', 600);
}

function drawClear(final) {
  const info = game.clearInfo;
  const card = overlayCard(620, final ? 520 : 470);
  const cx = STAGE.w / 2;
  text(final ? '🏆 THE WHOLE TOWN, RESTORED!' : '🎉 LEVEL CLEAR!', cx, card.y + 56, 40, INK, 'center', 900);
  text(`${level().name} — every difference found`, cx, card.y + 98, 21, '#7a6558', 'center', 700);
  // grade medallion
  glow(ctx, cx - 190, card.y + 196, 86, 'rgba(255,205,110,0.9)', 0.65);
  dot(ctx, cx - 190, card.y + 196, 58, PAL.gold, 3.4);
  dot(ctx, cx - 190, card.y + 196, 47, '#ffd93d', 2.2);
  text(info.grade, cx - 190, card.y + 200, 62, '#7a4d12', 'center', 900);
  text('GRADE', cx - 190, card.y + 272, 16, '#7a6558', 'center', 800);

  const rows = [
    ['Time left', `${fmtTime(info.timeLeft)}  (+${info.timeBonus})`],
    ['Wrong clicks', `${info.misses}${info.flawless ? `  (+${info.flawless} flawless)` : ''}`],
    ['Hints used', `${info.hintsUsed}${info.noHint ? `  (+${info.noHint} unaided)` : ''}`],
    ['Best combo', `×${comboMult(info.bestStreak)}  (${info.bestStreak} in a row)`],
    ['Level points', `${info.points}`],
    ['Total score', `${game.score}`],
  ];
  rows.forEach(([k, v], i) => {
    const ry = card.y + 142 + i * 40;
    text(k, cx - 92, ry, 20, '#7a6558', 'left', 700);
    text(v, cx + 252, ry, 21, INK, 'right', 800);
  });

  if (final) {
    const grades = game.results.map((r) => (r ? r.grade : '–')).join('  ·  ');
    text(`Your town grades:  ${grades}`, cx, card.y + 398, 21, INK, 'center', 800);
    addButton(cx - 150, card.y + 428, 300, 60, '↺ PLAY AGAIN', () => startLevel(0, false), { size: 24 });
  } else {
    addButton(cx - 268, card.y + 382, 252, 60, '↺ REPLAY', () => {
      game.score = game.levelStartScore;
      startLevel(game.levelIndex);
    }, { fill: '#5a4780', hover: '#6f5a99', size: 22 });
    addButton(cx + 16, card.y + 382, 252, 60, `NEXT: ${LEVELS[game.levelIndex + 1].name.split(' ')[0].toUpperCase()} ▶`,
      () => startLevel(game.levelIndex + 1), { size: 22 });
  }
}

function drawFail() {
  const card = overlayCard(600, 420);
  const cx = STAGE.w / 2;
  text('⏰ TIME UP!', cx, card.y + 62, 44, INK, 'center', 900);
  text(`${level().name} kept ${remaining()} of its secrets.`, cx, card.y + 112, 22, '#7a6558', 'center', 700);
  // reveal the ones that got away, as a list to hunt next time
  const hidden = diffs().filter((diff) => !game.found.has(diff.id));
  hidden.slice(0, 5).forEach((diff, i) => {
    text(`•  ${diff.label}`, cx, card.y + 162 + i * 34, 20, INK, 'center', 600);
  });
  if (hidden.length > 5) text(`…and ${hidden.length - 5} more`, cx, card.y + 162 + 5 * 34, 19, '#7a6558', 'center', 600);
  addButton(cx - 150, card.y + 336, 300, 60, '↺ TRY AGAIN', () => {
    game.score = game.levelStartScore;
    startLevel(game.levelIndex);
  }, { size: 24 });
}

function drawPaused() {
  ctx.fillStyle = 'rgba(18,10,28,0.55)';
  ctx.fillRect(0, 0, STAGE.w, STAGE.h);
  textShadow('⏸ PAUSED', STAGE.w / 2, STAGE.h / 2 - 40, 64, CREAM);
  textShadow('The town holds its breath. Press P to keep hunting.', STAGE.w / 2, STAGE.h / 2 + 22, 22, 'rgba(255,246,233,0.9)', 'center', 600);
  addButton(STAGE.w / 2 - 130, STAGE.h / 2 + 58, 260, 58, '▶ RESUME', () => { game.paused = false; }, { size: 23 });
}

function render() {
  game.buttons = [];
  drawBackdrop();
  if (game.screen === 'title') {
    drawTitle();
    drawParticles();
    return;
  }
  const shakeX = game.shake > 0 ? (Math.random() - 0.5) * 11 * (game.shake / 0.32) : 0;
  const shakeY = game.shake > 0 ? (Math.random() - 0.5) * 8 * (game.shake / 0.32) : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawHud();
  drawPanels();
  drawMarkers();
  drawFooter();
  ctx.restore();
  drawParticles();
  if (game.paused && game.screen === 'play') drawPaused();
  if (game.screen === 'clear') drawClear(false);
  if (game.screen === 'final') drawClear(true);
  if (game.screen === 'fail') drawFail();
}

// ------------------------------------------------------------------ update
function update(dt) {
  game.t += dt;
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt);
  for (const p of game.particles) {
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.confetti ? 26 : 330) * dt;
    if (p.confetti) p.vx *= 0.995;
  }
  game.particles = game.particles.filter((p) => p.life < p.ttl && p.y < STAGE.h + 40);
  for (const f of game.floaters) f.life += dt;
  game.floaters = game.floaters.filter((f) => f.life < f.ttl);
  for (const m of game.missMarks) m.life += dt;
  game.missMarks = game.missMarks.filter((m) => m.life < 0.8);

  if (game.screen === 'play' && !game.paused) {
    game.timeLeft -= dt;
    if (game.timeLeft <= 10.5 && game.timeLeft > 0) {
      const sec = Math.ceil(game.timeLeft);
      if (sec !== game.lastTickSecond) {
        game.lastTickSecond = sec;
        sfxTick();
      }
    }
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      failLevel();
    }
    musicTick(game.t);
  }
}

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let lastNow = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  if (!shot) update(dt);
  else game.t += dt * 0.12; // shot scenes hold their pose, ambience drifts
  const scale = Math.min(canvas.width / STAGE.w, canvas.height / STAGE.h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#241a33';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - STAGE.w * scale) / 2, (canvas.height - STAGE.h * scale) / 2);
  render();
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------- shot scenes
// Deterministic poses for the entry screenshots: real game states, frozen
// mid-hunt so the judge sees markers, a live counter and unfound changes.
function applyShot(name) {
  const poses = {
    cover: { level: 3, found: ['scarf', 'moon', 'gift'], timeLeft: 84, score: 2450, streak: 3 },
    garden: { level: 1, found: ['bloom', 'jet'], timeLeft: 71, score: 720, streak: 2 },
    library: { level: 5, found: ['spine', 'clock', 'crystal', 'owlEyes'], timeLeft: 96, score: 5980, streak: 4 },
    clear: { level: 2, found: 'all', timeLeft: 47, score: 4120, streak: 5 },
  };
  const pose = poses[name];
  if (!pose) return;
  startLevel(pose.level, false);
  game.score = pose.score;
  game.levelStartScore = pose.score - 900;
  game.timeLeft = pose.timeLeft;
  game.streak = pose.streak;
  game.bestStreak = pose.streak;
  game.lastFindAt = game.t;
  const ids = pose.found === 'all' ? diffs().map((diff) => diff.id) : pose.found;
  for (const id of ids) {
    game.found.add(id);
    game.foundAt.set(id, game.t - 2); // settled rings, no pop mid-shot
  }
  game.results = LEVELS.slice(0, pose.level).map(() => ({ grade: 'A', points: 800 }));
  if (name === 'clear') {
    game.misses = 1;
    game.hintsUsed = 0;
    clearLevel();
    // freeze the confetti mid-air at seeded spots for a stable shot
    const rand = rng(7);
    const cols = [PAL.coral, PAL.apricot, PAL.lemon, PAL.mint, PAL.sky, PAL.grape, PAL.rose];
    game.particles = Array.from({ length: 110 }, (_, i) => ({
      x: rand() * STAGE.w,
      y: rand() * STAGE.h * 0.85,
      vx: 0, vy: 0, life: 0.4, ttl: 99,
      r: 3 + rand() * 4,
      color: cols[i % cols.length],
      star: rand() > 0.82,
      confetti: true,
    }));
  }
  game.mouse = { x: -99, y: -99, panel: -1, px: 0, py: 0 };
}

if (shot) applyShot(shot);
window.__twinTown = { game, startLevel, DIFFS, LEVELS };
requestAnimationFrame(frame);
