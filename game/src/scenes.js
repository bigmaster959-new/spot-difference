// Twin Town — the six paintings. Each scene is drawn twice per frame:
// once as-is (left panel) and once with its planted changes (right panel).
// A painter receives `d`, a map of difference ids that are "switched on";
// the left panel passes {}, the right panel passes every id. Everything
// else — seeded stars, sprinkles, paper grain — is identical by
// construction, so the only differences on screen are the intended ones.
//
// DIFFS lists where each change lives (panel coordinates) so the game can
// judge clicks and draw markers. `alt` is a second hotspot for changes
// that move something: clicking where it was counts too.

import { INK, PAL, PANEL, rng } from './config.js';
import {
  rr, circle, ellipse, ink, box, dot, line, skyGrad, glow, shadow,
  cloud, star4, heart, windowRound, windowRect, cat, bird, gull,
  pine, flower, mushroom, lampPost,
} from './paint.js';

const W = PANEL.w;
const H = PANEL.h;

export const DIFFS = {
  bakery: [
    { id: 'roof', x: 318, y: 128, r: 42, label: 'the middle roof changed colour' },
    { id: 'sign', x: 118, y: 196, r: 36, label: 'the bread on the sign vanished' },
    { id: 'lamp', x: 534, y: 330, r: 40, label: 'a lamp post appeared' },
    { id: 'catTail', x: 448, y: 428, r: 38, label: "the cat's tail drooped" },
    { id: 'cloud', x: 486, y: 58, r: 40, label: 'an extra little cloud drifted in' },
  ],
  garden: [
    { id: 'bloom', x: 96, y: 356, r: 38, label: 'the big bloom turned yellow' },
    { id: 'butterfly', x: 452, y: 150, r: 36, alt: { x: 392, y: 196 }, label: 'the butterfly fluttered away' },
    { id: 'spots', x: 512, y: 404, r: 36, label: 'the mushroom grew more spots' },
    { id: 'jet', x: 298, y: 252, r: 40, label: "the fountain's top jet stopped" },
    { id: 'snail', x: 168, y: 440, r: 38, label: "the snail's shell changed colour" },
    { id: 'frog', x: 438, y: 438, r: 36, label: 'a frog hopped onto the lily pad' },
  ],
  lighthouse: [
    { id: 'sail', x: 128, y: 300, r: 42, label: 'the sail stripes changed colour' },
    { id: 'gull', x: 330, y: 92, r: 36, label: 'one gull flew off' },
    { id: 'towerWindow', x: 452, y: 196, r: 36, label: 'a lighthouse window went dark' },
    { id: 'umbrella', x: 196, y: 428, r: 42, label: 'the beach umbrella changed colour' },
    { id: 'shell', x: 520, y: 452, r: 34, label: 'an extra shell washed up' },
    { id: 'sun', x: 86, y: 84, r: 46, label: 'the sun swelled bigger' },
    { id: 'crab', x: 352, y: 448, r: 38, label: "the crab's claw grew" },
  ],
  cabin: [
    { id: 'scarf', x: 128, y: 356, r: 38, label: "the snowman's scarf changed colour" },
    { id: 'windowDark', x: 394, y: 359, r: 38, label: 'a cabin window went dark' },
    { id: 'pineSnow', x: 516, y: 300, r: 44, label: 'the tall pine shook off its snow' },
    { id: 'moon', x: 504, y: 76, r: 42, label: 'the crescent moon filled out' },
    { id: 'footprints', x: 252, y: 452, r: 40, label: 'footprints appeared in the snow' },
    { id: 'smoke', x: 330, y: 168, r: 40, label: 'a smoke ring went missing' },
    { id: 'brightStar', x: 196, y: 84, r: 36, label: 'a bright star joined the sky' },
    { id: 'gift', x: 452, y: 428, r: 36, label: 'a gift appeared by the door' },
  ],
  observatory: [
    { id: 'ring', x: 118, y: 110, r: 48, label: 'the ringed planet lost its ring' },
    { id: 'rocketWindows', x: 478, y: 268, r: 40, label: 'the rocket lost a window' },
    { id: 'plant', x: 84, y: 420, r: 40, label: 'the alien plant changed colour' },
    { id: 'meteor', x: 330, y: 84, r: 38, alt: { x: 262, y: 130 }, label: 'the meteor streaked elsewhere' },
    { id: 'dish', x: 192, y: 262, r: 40, label: 'a second dish appeared on the dome' },
    { id: 'planetSpots', x: 512, y: 96, r: 40, label: 'the small planet grew spots' },
    { id: 'badge', x: 356, y: 428, r: 36, label: "the astronaut's badge changed shape" },
    { id: 'comet', x: 164, y: 186, r: 42, label: "the comet's tail grew longer" },
    { id: 'satellite', x: 428, y: 160, r: 36, label: 'a little satellite drifted in' },
  ],
  library: [
    { id: 'spine', x: 104, y: 150, r: 38, label: 'a book spine changed colour' },
    { id: 'candle', x: 470, y: 208, r: 36, label: 'a floating candle went out' },
    { id: 'owlEyes', x: 512, y: 330, r: 38, label: 'the owl closed its eyes' },
    { id: 'crystal', x: 298, y: 404, r: 42, label: 'the crystal changed colour' },
    { id: 'clock', x: 298, y: 96, r: 42, label: 'the clock hands moved' },
    { id: 'floatBook', x: 188, y: 262, r: 38, alt: { x: 140, y: 310 }, label: 'the floating book drifted' },
    { id: 'sparkles', x: 404, y: 128, r: 40, label: 'extra magic sparkles appeared' },
    { id: 'key', x: 96, y: 438, r: 34, label: 'a golden key appeared on the rug' },
    { id: 'curtain', x: 512, y: 110, r: 42, label: 'the curtain changed colour' },
    { id: 'catEyes', x: 420, y: 446, r: 40, label: 'the library cat woke up' },
  ],
};

// Faint paper grain over every painting, same seed both panels.
function grain(ctx, seed) {
  const rand = rng(seed);
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = '#5a4030';
  for (let i = 0; i < 260; i++) {
    ctx.fillRect(rand() * W, rand() * H, 1.6, 1.6);
  }
  ctx.restore();
}

function hills(ctx, y, color, bumps) {
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, y);
  for (const [x, dy] of bumps) ctx.quadraticCurveTo(x, y + dy, x + 90, y);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

// ---------------------------------------------------------------- bakery
function paintBakery(ctx, d, t) {
  skyGrad(ctx, W, H, [[0, '#ffe3b3'], [0.55, '#ffd9a0'], [1, '#ffc98f']]);
  glow(ctx, 70, 66, 90, 'rgba(255,205,110,0.9)', 0.8);
  dot(ctx, 70, 66, 30, PAL.lemon, 2.6);
  cloud(ctx, 196, 58, 0.9);
  cloud(ctx, 372, 42, 0.7, '#fff3e0');
  if (d.cloud) cloud(ctx, 486, 58, 0.62);
  bird(ctx, 300, 96, 0.8, PAL.sky);
  bird(ctx, 340, 76, 0.6, PAL.rose, false);

  // back row of houses
  const houses = [
    { x: 18, w: 120, h: 190, wall: '#ffe9d2', roof: PAL.mint },
    { x: 252, w: 132, h: 216, wall: '#ffe2e0', roof: d.roof ? PAL.grape : PAL.coral },
    { x: 404, w: 118, h: 178, wall: '#e3f0ff', roof: PAL.sky },
  ];
  for (const hs of houses) {
    const top = 372 - hs.h;
    box(ctx, hs.x, top + 44, hs.w, hs.h - 44, 8, hs.wall, 2.6);
    ctx.beginPath();
    ctx.moveTo(hs.x - 10, top + 52);
    ctx.lineTo(hs.x + hs.w / 2, top - 6);
    ctx.lineTo(hs.x + hs.w + 10, top + 52);
    ctx.closePath();
    ink(ctx, hs.roof, 2.6);
    windowRect(ctx, hs.x + 16, top + 74, 30, 38, false, PAL.rose);
    windowRect(ctx, hs.x + hs.w - 46, top + 74, 30, 38, false, PAL.mint);
    box(ctx, hs.x + hs.w / 2 - 15, 372 - 56, 30, 56, 12, PAL.woodDark, 2.4);
    dot(ctx, hs.x + hs.w / 2 + 8, 372 - 28, 3, PAL.gold, 1.4);
  }

  // the bakery itself, front left, with striped awning
  box(ctx, 44, 238, 172, 148, 10, '#fff3df', 3);
  ctx.beginPath();
  ctx.moveTo(34, 244);
  ctx.lineTo(130, 196);
  ctx.lineTo(226, 244);
  ctx.closePath();
  ink(ctx, PAL.coralDeep, 2.8);
  // hanging sign with a loaf of bread
  line(ctx, 118, 214, 118, 228, INK, 3);
  box(ctx, 86, 228, 64, 46, 10, '#8a5a3b', 2.6);
  if (!d.sign) {
    ellipse(ctx, 118, 254, 19, 11);
    ink(ctx, '#e8a558', 2.2);
    for (const dx of [-9, 0, 9]) line(ctx, 118 + dx - 3, 248, 118 + dx + 3, 254, '#b97a35', 2.4);
  } else {
    star4(ctx, 118, 251, 9, PAL.lemon);
  }
  // awning stripes
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    const x = 52 + i * 26;
    ctx.moveTo(x, 292);
    ctx.lineTo(x + 26, 292);
    ctx.lineTo(x + 22, 318);
    ctx.quadraticCurveTo(x + 13, 326, x + 4, 318);
    ctx.closePath();
    ink(ctx, i % 2 ? '#ffffff' : PAL.coral, 2);
  }
  // shop window full of cakes
  box(ctx, 62, 326, 92, 52, 8, '#cfe8f7', 2.6);
  const cakeCols = [PAL.rose, PAL.lemon, PAL.mint, PAL.grape];
  cakeCols.forEach((c, i) => {
    const cx = 80 + i * 22;
    box(ctx, cx - 8, 356, 16, 14, 3, '#fff8ec', 1.8);
    ctx.beginPath();
    ctx.arc(cx, 356, 8, Math.PI, 0);
    ink(ctx, c, 1.8);
    dot(ctx, cx, 346, 3, PAL.coralDeep, 1.2);
  });
  box(ctx, 168, 322, 36, 64, 14, PAL.mintDeep, 2.6);
  windowRound(ctx, 186, 342, 9, true);
  // flower boxes
  for (const fx of [70, 96, 122]) flower(ctx, fx, 392, 0.8, PAL.rose);
  box(ctx, 56, 398, 104, 14, 5, PAL.wood, 2.2);

  // bunting strung between the houses + a round street tree
  ctx.beginPath();
  ctx.moveTo(216, 236);
  ctx.quadraticCurveTo(330, 282, 452, 238);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  const flagCols = [PAL.coral, PAL.lemon, PAL.mint, PAL.sky, PAL.rose, PAL.grape];
  for (let i = 0; i < 9; i++) {
    const fx = 238 + i * 24;
    const fy = 248 + Math.sin((i / 8) * Math.PI) * 16 - i * 0.4;
    ctx.beginPath();
    ctx.moveTo(fx - 9, fy);
    ctx.lineTo(fx + 9, fy + 1);
    ctx.lineTo(fx, fy + 20);
    ctx.closePath();
    ink(ctx, flagCols[i % flagCols.length], 1.9);
  }
  shadow(ctx, 556, 392, 34, 0.14);
  box(ctx, 550, 330, 12, 58, 5, PAL.woodDark, 2.4);
  dot(ctx, 556, 306, 36, PAL.leaf, 2.8);
  dot(ctx, 528, 326, 24, PAL.leafDark, 2.4);
  dot(ctx, 584, 326, 24, PAL.leaf, 2.4);
  for (const [ax, ay] of [[540, 292], [566, 312], [552, 330], [580, 296]]) dot(ctx, ax, ay, 5, PAL.coral, 1.8);

  // street
  ctx.fillStyle = '#e8b07d';
  ctx.fillRect(0, 386, W, H - 386);
  ctx.fillStyle = '#d99a63';
  ctx.fillRect(0, 386, W, 10);
  const rand = rng(41);
  ctx.fillStyle = 'rgba(122,78,44,0.35)';
  for (let i = 0; i < 46; i++) ellipse(ctx, rand() * W, 404 + rand() * 78, 13, 4), ctx.fill();

  // bicycle leaning by the middle house
  ctx.save();
  ctx.translate(300, 424);
  for (const wx of [-30, 30]) { circle(ctx, wx, 22, 17); ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.stroke(); dot(ctx, wx, 22, 3.4, PAL.slate, 1.4); }
  line(ctx, -30, 22, -4, -8, PAL.coralDeep, 4);
  line(ctx, -4, -8, 30, 22, PAL.coralDeep, 4);
  line(ctx, -30, 22, 8, 20, PAL.coralDeep, 4);
  line(ctx, 8, 20, -4, -8, PAL.coralDeep, 4);
  line(ctx, -10, -14, 2, -14, INK, 4.4);
  line(ctx, 30, 22, 24, -12, INK, 3.4);
  line(ctx, 16, -14, 32, -10, INK, 3.6);
  box(ctx, 14, -4, 26, 18, 4, PAL.wood, 2);
  flower(ctx, 27, -12, 0.62, PAL.lemon);
  ctx.restore();

  lampPost(ctx, 238, 452, 0.92, false);
  if (d.lamp) lampPost(ctx, 534, 452, 0.92, false);
  // crates of bread outside the shop
  box(ctx, 228, 424, 44, 30, 5, PAL.wood, 2.4);
  for (const dx of [238, 252, 264]) { ellipse(ctx, dx, 424, 10, 6.4); ink(ctx, '#e8a558', 2); }
  cat(ctx, 448, 436, 1.05, '#f2a65a', { tailUp: !d.catTail });
  flower(ctx, 540, 462, 0.9, PAL.grape);
  flower(ctx, 562, 470, 0.75, PAL.rose);
  flower(ctx, 36, 466, 0.85, PAL.sky);
  grain(ctx, 7);
}

// ---------------------------------------------------------------- garden
function paintGarden(ctx, d, t) {
  skyGrad(ctx, W, H, [[0, '#bfe8f2'], [0.6, '#d8f3e3'], [1, '#eaf7d8']]);
  // rainbow after the rain
  ctx.save();
  ctx.globalAlpha = 0.75;
  const bands = [PAL.coral, PAL.apricot, PAL.lemon, PAL.mint, PAL.sky, PAL.grape];
  bands.forEach((c, i) => {
    ctx.beginPath();
    ctx.arc(298, 300, 252 - i * 13, Math.PI, 0);
    ctx.strokeStyle = c;
    ctx.lineWidth = 12;
    ctx.stroke();
  });
  ctx.restore();
  cloud(ctx, 92, 66, 0.95);
  cloud(ctx, 500, 52, 0.8);
  dot(ctx, 540, 108, 24, PAL.lemon, 2.6);
  glow(ctx, 540, 108, 66, 'rgba(255,220,120,0.9)', 0.7);
  hills(ctx, 318, '#8fd0a0', [[60, -46], [240, -30], [420, -52]]);
  hills(ctx, 372, '#6db56a', [[120, -34], [360, -26]]);
  ctx.fillStyle = '#5da85e';
  ctx.fillRect(0, 420, W, H - 420);

  // mushroom house
  shadow(ctx, 96, 338, 62);
  box(ctx, 58, 262, 76, 74, 14, '#fdf3e3', 2.8);
  ctx.beginPath();
  ctx.arc(96, 268, 62, Math.PI, 0);
  ctx.quadraticCurveTo(96, 282, 34, 268);
  ctx.closePath();
  ink(ctx, PAL.coral, 2.8);
  for (const [sx, sy] of [[66, 240], [96, 222], [126, 242], [82, 256], [112, 258]]) dot(ctx, sx, sy, 6, '#ffffff', 1.6);
  box(ctx, 82, 292, 28, 44, 13, PAL.woodDark, 2.4);
  windowRound(ctx, 62, 292, 10, true);
  windowRound(ctx, 130, 292, 10, true);

  // fountain
  shadow(ctx, 298, 402, 86);
  ellipse(ctx, 298, 392, 84, 20);
  ink(ctx, '#cfd8e3', 2.8);
  ellipse(ctx, 298, 388, 72, 15);
  ink(ctx, '#8fd0f0', 2.2);
  box(ctx, 290, 330, 16, 56, 6, '#b9c6d4', 2.4);
  ellipse(ctx, 298, 332, 38, 10);
  ink(ctx, '#cfd8e3', 2.6);
  ellipse(ctx, 298, 329, 30, 7);
  ink(ctx, '#8fd0f0', 2);
  dot(ctx, 298, 312, 9, '#b9c6d4', 2.4);
  // water arcs — the tall centre jet is a difference
  ctx.strokeStyle = 'rgba(90,169,230,0.85)';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(298, 306);
    ctx.quadraticCurveTo(298 + dir * 34, 300, 298 + dir * 44, 330);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(298 + dir * 30, 336);
    ctx.quadraticCurveTo(298 + dir * 56, 344, 298 + dir * 62, 384);
    ctx.stroke();
  }
  if (!d.jet) {
    ctx.beginPath();
    ctx.moveTo(298, 304);
    ctx.quadraticCurveTo(292, 262, 298, 238);
    ctx.quadraticCurveTo(304, 262, 298, 304);
    ctx.stroke();
    dot(ctx, 298, 234, 4.6, '#bfe6ff', 1.4);
    dot(ctx, 286, 252, 3.4, '#bfe6ff', 1.2);
    dot(ctx, 310, 252, 3.4, '#bfe6ff', 1.2);
  }
  // ripples + lily pads
  for (const [rx, ry] of [[252, 390], [344, 394]]) {
    ellipse(ctx, rx, ry, 15, 4);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // pond corner with lily pads and the frog
  ellipse(ctx, 452, 452, 118, 34);
  ink(ctx, '#8fd0f0', 2.6);
  ellipse(ctx, 452, 448, 104, 27);
  ctx.fillStyle = '#a8dcf5';
  ctx.fill();
  for (const [lx, ly, lr] of [[392, 448, 20], [438, 440, 24], [508, 456, 18]]) {
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.arc(lx, ly, lr, 0.35, Math.PI * 2 - 0.35);
    ctx.closePath();
    ink(ctx, PAL.leaf, 2.2);
  }
  flower(ctx, 392, 442, 0.66, PAL.rose);
  if (d.frog) {
    ellipse(ctx, 438, 434, 15, 11);
    ink(ctx, '#58b368', 2.4);
    dot(ctx, 430, 424, 5.4, '#58b368', 2);
    dot(ctx, 446, 424, 5.4, '#58b368', 2);
    dot(ctx, 430, 423, 2.2, INK, 0.8);
    dot(ctx, 446, 423, 2.2, INK, 0.8);
    ctx.beginPath();
    ctx.arc(438, 436, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }

  // butterfly (moves), bee, birds
  const bx = d.butterfly ? 452 : 392;
  const by = d.butterfly ? 150 : 196;
  ctx.save();
  ctx.translate(bx, by + Math.sin(t * 2.4) * 3);
  for (const dir of [-1, 1]) {
    ellipse(ctx, dir * 13, -6, 13, 9, dir * -0.6);
    ink(ctx, PAL.grape, 2.2);
    ellipse(ctx, dir * 11, 7, 10, 7, dir * 0.5);
    ink(ctx, PAL.rose, 2);
    dot(ctx, dir * 14, -7, 3, '#ffffff', 1.2);
  }
  ellipse(ctx, 0, 0, 4, 12);
  ink(ctx, INK, 1.6);
  line(ctx, 0, -11, -7, -20, INK, 1.8);
  line(ctx, 0, -11, 7, -20, INK, 1.8);
  ctx.restore();
  bird(ctx, 470, 252, 0.85, PAL.sky);
  bird(ctx, 150, 150, 0.75, PAL.rose, false);

  // snail
  ctx.save();
  ctx.translate(168, 444);
  ellipse(ctx, 6, 8, 30, 10);
  ink(ctx, '#f2d5a0', 2.4);
  dot(ctx, -16, -8, 21, d.snail ? PAL.grape : PAL.apricot, 2.6);
  ctx.beginPath();
  ctx.arc(-16, -8, 13, 0, Math.PI * 2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-16, -8, 6, 0, Math.PI * 2);
  ctx.stroke();
  line(ctx, 30, 0, 38, -16, INK, 2.6);
  line(ctx, 22, -1, 24, -18, INK, 2.6);
  dot(ctx, 39, -18, 3.6, INK, 1.2);
  dot(ctx, 24, -20, 3.6, INK, 1.2);
  ctx.restore();

  mushroom(ctx, 512, 416, 1.15, PAL.grape, d.spots ? 5 : 3);
  mushroom(ctx, 548, 438, 0.8, PAL.coral, 3);
  mushroom(ctx, 44, 430, 0.9, PAL.sky, 2);
  flower(ctx, 96, 364, 1.5, d.bloom ? PAL.lemon : PAL.rose);
  flower(ctx, 140, 392, 1.0, PAL.grape);
  flower(ctx, 56, 400, 0.95, PAL.sky);
  flower(ctx, 214, 428, 1.0, PAL.coral);
  flower(ctx, 248, 452, 0.85, PAL.lemon);
  flower(ctx, 540, 368, 0.9, PAL.rose);
  flower(ctx, 330, 458, 0.8, PAL.grape);
  // grass tufts
  const rand = rng(97);
  ctx.strokeStyle = PAL.leafDark;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const gx = rand() * W;
    const gy = 392 + rand() * 92;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx - 3, gy - 10, gx - 6, gy - 13);
    ctx.moveTo(gx + 4, gy);
    ctx.quadraticCurveTo(gx + 5, gy - 11, gx + 9, gy - 14);
    ctx.stroke();
  }
  grain(ctx, 11);
}

// ------------------------------------------------------------ lighthouse
function paintLighthouse(ctx, d, t) {
  skyGrad(ctx, W, H, [[0, '#7a5fa8'], [0.42, '#e8798a'], [0.68, '#ffb37a'], [1, '#ffd9a0']]);
  const sunR = d.sun ? 44 : 32;
  glow(ctx, 86, 84, sunR * 2.6, 'rgba(255,190,110,0.95)', 0.85);
  dot(ctx, 86, 84, sunR, '#ffdf8e', 2.6);
  cloud(ctx, 230, 64, 0.8, '#ffd9c9');
  cloud(ctx, 520, 120, 0.66, '#f7c8d8');
  const gulls = [[196, 128, 0.9], [262, 104, 0.75], [330, 92, 0.85], [392, 122, 0.7], [150, 168, 0.65]];
  gulls.forEach(([gx, gy, gs], i) => {
    if (d.gull && i === 2) return;
    gull(ctx, gx, gy + Math.sin(t * 1.6 + i) * 2.4, gs);
  });

  // sea
  const sea = ctx.createLinearGradient(0, 268, 0, 430);
  sea.addColorStop(0, '#e88ca0');
  sea.addColorStop(0.35, '#7a7fc0');
  sea.addColorStop(1, '#3f5f9e');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 268, W, 162);
  // sun glitter path
  const rand = rng(53);
  ctx.fillStyle = 'rgba(255,220,150,0.75)';
  for (let i = 0; i < 42; i++) {
    const gy = 276 + rand() * 140;
    const spread = 14 + (gy - 268) * 0.32;
    const gx = 86 + (rand() - 0.5) * 2 * spread;
    ellipse(ctx, gx, gy, 6 + rand() * 9, 1.8);
    ctx.fill();
  }
  // wave caps
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 20; i++) {
    const wx = rand() * W;
    const wy = 286 + rand() * 128;
    ctx.beginPath();
    ctx.arc(wx, wy, 10, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  }

  // sailboat
  ctx.save();
  ctx.translate(128, 330 + Math.sin(t * 1.3) * 3);
  shadow(ctx, 0, 44, 56, 0.2);
  line(ctx, 0, 26, 0, -74, PAL.woodDark, 4.4);
  // mainsail with stripes
  ctx.beginPath();
  ctx.moveTo(4, -72);
  ctx.quadraticCurveTo(52, -30, 44, 22);
  ctx.lineTo(4, 22);
  ctx.closePath();
  ink(ctx, '#fff8ec', 2.6);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = d.sail ? PAL.mint : PAL.coral;
  for (const sy of [-52, -22, 8]) ctx.fillRect(0, sy, 58, 13);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(-4, -64);
  ctx.quadraticCurveTo(-40, -28, -36, 22);
  ctx.lineTo(-4, 22);
  ctx.closePath();
  ink(ctx, '#ffe9d2', 2.6);
  // pennant
  ctx.beginPath();
  ctx.moveTo(0, -76);
  ctx.lineTo(24, -70);
  ctx.lineTo(0, -62);
  ctx.closePath();
  ink(ctx, PAL.lemon, 2);
  // hull
  ctx.beginPath();
  ctx.moveTo(-52, 24);
  ctx.lineTo(52, 24);
  ctx.quadraticCurveTo(40, 48, 0, 50);
  ctx.quadraticCurveTo(-40, 48, -52, 24);
  ctx.closePath();
  ink(ctx, PAL.wood, 2.8);
  line(ctx, -48, 32, 48, 32, PAL.woodDark, 3);
  dot(ctx, -20, 38, 5, '#ffe9b0', 2);
  dot(ctx, 14, 38, 5, '#ffe9b0', 2);
  ctx.restore();

  // rocky point + lighthouse
  ctx.beginPath();
  ctx.moveTo(372, 430);
  ctx.quadraticCurveTo(400, 356, 452, 348);
  ctx.quadraticCurveTo(520, 342, 556, 392);
  ctx.lineTo(W, 430);
  ctx.lineTo(W, 470);
  ctx.lineTo(372, 470);
  ctx.closePath();
  ink(ctx, '#6b5a72', 2.8);
  ctx.beginPath();
  ctx.moveTo(420, 400);
  ctx.quadraticCurveTo(452, 378, 486, 398);
  ctx.quadraticCurveTo(452, 414, 420, 400);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  // tower with bands
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(424, 356);
  ctx.lineTo(436, 168);
  ctx.lineTo(468, 168);
  ctx.lineTo(480, 356);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = '#fff8ec';
  ctx.fillRect(418, 160, 68, 202);
  ctx.fillStyle = PAL.coralDeep;
  for (const by of [196, 252, 308]) ctx.fillRect(418, by, 68, 30);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(424, 356);
  ctx.lineTo(436, 168);
  ctx.lineTo(468, 168);
  ctx.lineTo(480, 356);
  ctx.closePath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.stroke();
  windowRound(ctx, 452, 196, 11, !d.towerWindow);
  windowRound(ctx, 452, 268, 11, true);
  box(ctx, 440, 318, 24, 38, 11, PAL.woodDark, 2.4);
  // lamp room + beam
  box(ctx, 430, 138, 44, 32, 6, '#ffe9b0', 2.8);
  glow(ctx, 452, 154, 58, 'rgba(255,225,140,0.95)', 0.8);
  dot(ctx, 452, 154, 10, '#fff3c4', 2.2);
  ctx.beginPath();
  ctx.moveTo(424, 140);
  ctx.lineTo(452, 112);
  ctx.lineTo(480, 140);
  ctx.closePath();
  ink(ctx, PAL.night, 2.6);
  ctx.save();
  ctx.globalAlpha = 0.28 + Math.sin(t * 0.9) * 0.05;
  ctx.beginPath();
  ctx.moveTo(444, 150);
  ctx.lineTo(238, 96);
  ctx.lineTo(252, 168);
  ctx.closePath();
  ctx.fillStyle = '#ffe9a8';
  ctx.fill();
  ctx.restore();

  // beach
  ctx.beginPath();
  ctx.moveTo(0, 430);
  ctx.quadraticCurveTo(220, 408, 420, 432);
  ctx.lineTo(W, 446);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ink(ctx, '#f7dcab', 2.4);
  // umbrella + towel + basket
  shadow(ctx, 196, 472, 62, 0.14);
  line(ctx, 196, 472, 188, 404, PAL.woodDark, 4.4);
  ctx.beginPath();
  ctx.arc(188, 406, 58, Math.PI, 0);
  ctx.quadraticCurveTo(188, 388, 130, 406);
  ctx.closePath();
  ink(ctx, d.umbrella ? PAL.mint : PAL.coral, 2.8);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const dx of [-38, 0, 38]) {
    ctx.beginPath();
    ctx.moveTo(188 + dx - 12, 406);
    ctx.lineTo(188 + dx, 350);
    ctx.lineTo(188 + dx + 12, 406);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  dot(ctx, 188, 346, 5, PAL.gold, 2);
  box(ctx, 150, 464, 92, 20, 6, PAL.sky, 2.2);
  box(ctx, 150, 470, 92, 6, 3, '#ffffff', 1.4);
  box(ctx, 258, 452, 36, 26, 5, PAL.wood, 2.4);
  ctx.beginPath();
  ctx.arc(276, 452, 15, Math.PI, 0);
  ctx.strokeStyle = PAL.woodDark;
  ctx.lineWidth = 3.4;
  ctx.stroke();
  // starfish + shells
  star4(ctx, 84, 462, 15, PAL.apricot);
  const shell = (sx, sy, c) => {
    ctx.beginPath();
    ctx.arc(sx, sy, 11, Math.PI, 0);
    ctx.quadraticCurveTo(sx, sy + 6, sx - 11, sy);
    ctx.closePath();
    ink(ctx, c, 2);
    for (const a of [-0.6, 0, 0.6]) line(ctx, sx, sy + 3, sx + Math.sin(a) * 10, sy - Math.cos(a) * 10, INK, 1.6);
  };
  shell(316, 468, PAL.rose);
  shell(470, 462, '#f2c9a0');
  shell(556, 474, PAL.grape);
  if (d.shell) shell(520, 452, PAL.sky);
  // crab with one growing claw
  ctx.save();
  ctx.translate(352, 452);
  shadow(ctx, 0, 14, 30, 0.14);
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 3; i++) line(ctx, dir * 14, 4 + i * 3, dir * (28 + i * 3), 12 + i * 2, PAL.coralDeep, 3);
  }
  ellipse(ctx, 0, 0, 20, 13);
  ink(ctx, PAL.coral, 2.6);
  const clawR = d.crab ? 15 : 9.5;
  dot(ctx, -26, -12, 9.5, PAL.coral, 2.4);
  dot(ctx, 26, -12, clawR, PAL.coral, 2.4);
  line(ctx, -26, -18, -20, -24, INK, 2.4);
  line(ctx, 26, -12 - clawR * 0.6, 26 + clawR * 0.5, -12 - clawR, INK, 2.4);
  line(ctx, -6, -10, -8, -20, INK, 2.4);
  line(ctx, 6, -10, 8, -20, INK, 2.4);
  dot(ctx, -8, -22, 3.6, INK, 1.2);
  dot(ctx, 8, -22, 3.6, INK, 1.2);
  ctx.beginPath();
  ctx.arc(0, 2, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  grain(ctx, 13);
}

// ----------------------------------------------------------------- cabin
function paintCabin(ctx, d, t) {
  skyGrad(ctx, W, H, [[0, '#1d2447'], [0.55, '#33406e'], [1, '#5a6aa8']]);
  // stars, same seed both panels
  const rand = rng(71);
  for (let i = 0; i < 90; i++) {
    const sx = rand() * W;
    const sy = rand() * 300;
    const sr = 0.9 + rand() * 1.7;
    ctx.save();
    ctx.globalAlpha = 0.55 + rand() * 0.45;
    dot(ctx, sx, sy, sr, '#fff6d8', 0.4);
    ctx.restore();
  }
  if (d.brightStar) {
    glow(ctx, 196, 84, 30, 'rgba(255,240,180,0.95)', 0.8);
    star4(ctx, 196, 84, 13, '#ffe9a8');
  }
  // moon: crescent, or full when the difference is on
  glow(ctx, 504, 76, 74, 'rgba(255,240,200,0.8)', 0.55);
  dot(ctx, 504, 76, 30, '#fdf3d0', 2.6);
  if (!d.moon) {
    ctx.save();
    circle(ctx, 520, 66, 26);
    ctx.clip();
    skyGrad(ctx, W, H, [[0, '#1d2447'], [0.55, '#33406e'], [1, '#5a6aa8']]);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(504, 76, 30, Math.PI * 0.32, Math.PI * 1.68);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.stroke();
  } else {
    dot(ctx, 494, 66, 6, '#e8d9ae', 1.4);
    dot(ctx, 514, 88, 4.6, '#e8d9ae', 1.4);
    dot(ctx, 516, 62, 3.6, '#e8d9ae', 1.2);
  }
  // far pines silhouette
  for (const [px, ps] of [[36, 1.15], [86, 0.9], [150, 1.25], [560, 1.05]]) {
    pine(ctx, px, 348, ps, '#2c3a5e', true);
  }
  hills(ctx, 356, '#dfe9f7', [[80, -30], [300, -18], [480, -34]]);
  ctx.fillStyle = '#eef4fc';
  ctx.fillRect(0, 412, W, H - 412);
  // sparkle snow
  const srand = rng(83);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 60; i++) {
    const sx = srand() * W;
    const sy = 360 + srand() * 124;
    ctx.fillRect(sx, sy, 2.2, 2.2);
  }

  // cabin
  shadow(ctx, 392, 442, 118, 0.16);
  box(ctx, 300, 292, 184, 142, 10, '#8a5a3b', 3);
  for (const ly of [322, 352, 382, 412]) line(ctx, 304, ly, 480, ly, 'rgba(67,48,43,0.4)', 2.4);
  // roof with snow cap
  ctx.beginPath();
  ctx.moveTo(282, 300);
  ctx.lineTo(392, 216);
  ctx.lineTo(502, 300);
  ctx.closePath();
  ink(ctx, '#6e4630', 3);
  ctx.beginPath();
  ctx.moveTo(282, 300);
  ctx.lineTo(392, 216);
  ctx.lineTo(502, 300);
  ctx.quadraticCurveTo(452, 282, 392, 292);
  ctx.quadraticCurveTo(332, 282, 282, 300);
  ctx.closePath();
  ink(ctx, '#ffffff', 2.4);
  // chimney + smoke rings (one ring is a difference)
  box(ctx, 318, 196, 30, 52, 5, '#9a6a52', 2.6);
  box(ctx, 312, 188, 42, 14, 5, '#ffffff', 2.4);
  const rings = d.smoke ? [[330, 168, 10], [322, 140, 13]] : [[330, 168, 10], [322, 140, 13], [336, 108, 16]];
  for (const [rx, ry, rrad] of rings) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    dot(ctx, rx, ry, rrad, '#e8eef7', 2);
    ctx.restore();
  }
  // windows and door
  windowRect(ctx, 322, 336, 42, 46, true, PAL.coral);
  windowRect(ctx, 374, 336, 40, 46, !d.windowDark, PAL.mint);
  windowRound(ctx, 392, 250, 13, true);
  box(ctx, 428, 336, 42, 98, 16, '#5f3d28', 2.8);
  windowRound(ctx, 449, 362, 10, true);
  dot(ctx, 438, 392, 3.6, PAL.gold, 1.4);
  // wreath on the door
  circle(ctx, 449, 398, 11);
  ctx.strokeStyle = PAL.leafDark;
  ctx.lineWidth = 6;
  ctx.stroke();
  dot(ctx, 449, 388, 3.4, PAL.coral, 1.2);
  dot(ctx, 439, 402, 3.4, PAL.coral, 1.2);
  dot(ctx, 459, 402, 3.4, PAL.coral, 1.2);
  // string lights along the eaves
  const bulbCols = [PAL.coral, PAL.lemon, PAL.mint, PAL.sky, PAL.rose];
  for (let i = 0; i < 9; i++) {
    const bx = 300 + i * 23;
    const by = 306 + Math.sin(i * 1.1) * 5;
    line(ctx, bx, 300, bx, by, INK, 1.6);
    glow(ctx, bx, by + 5, 13, 'rgba(255,220,140,0.9)', 0.6);
    dot(ctx, bx, by + 5, 4.2, bulbCols[i % bulbCols.length], 1.6);
  }
  if (d.gift) {
    box(ctx, 434, 420, 36, 30, 5, PAL.rose, 2.6);
    box(ctx, 448, 420, 8, 30, 2, PAL.lemon, 1.8);
    box(ctx, 434, 432, 36, 7, 2, PAL.lemon, 1.8);
    ellipse(ctx, 444, 416, 8, 5, -0.5);
    ink(ctx, PAL.lemon, 2);
    ellipse(ctx, 460, 416, 8, 5, 0.5);
    ink(ctx, PAL.lemon, 2);
  }

  // snowman
  shadow(ctx, 128, 452, 52, 0.14);
  dot(ctx, 128, 420, 34, '#ffffff', 2.8);
  dot(ctx, 128, 368, 25, '#ffffff', 2.8);
  dot(ctx, 128, 330, 18, '#ffffff', 2.8);
  // stick arms
  line(ctx, 108, 366, 72, 338, PAL.woodDark, 4);
  line(ctx, 80, 346, 70, 330, PAL.woodDark, 3);
  line(ctx, 148, 366, 184, 344, PAL.woodDark, 4);
  line(ctx, 176, 350, 188, 334, PAL.woodDark, 3);
  // face + carrot
  dot(ctx, 121, 326, 2.6, INK, 0.8);
  dot(ctx, 135, 326, 2.6, INK, 0.8);
  ctx.beginPath();
  ctx.moveTo(128, 332);
  ctx.lineTo(152, 336);
  ctx.lineTo(128, 340);
  ctx.closePath();
  ink(ctx, PAL.apricot, 2);
  for (const [mx, my] of [[118, 342], [128, 345], [138, 342]]) dot(ctx, mx, my, 1.8, INK, 0.6);
  dot(ctx, 128, 374, 3.4, INK, 1);
  dot(ctx, 128, 390, 3.4, INK, 1);
  // hat
  box(ctx, 106, 300, 44, 9, 4, PAL.night, 2.4);
  box(ctx, 114, 272, 28, 30, 5, PAL.night, 2.4);
  box(ctx, 114, 292, 28, 9, 3, PAL.coral, 1.8);
  // scarf (colour is a difference)
  const scarf = d.scarf ? PAL.sky : PAL.coral;
  rr(ctx, 104, 346, 48, 14, 7);
  ink(ctx, scarf, 2.4);
  box(ctx, 138, 356, 15, 34, 6, scarf, 2.4);
  line(ctx, 138, 382, 153, 382, '#ffffff', 3);
  line(ctx, 138, 390, 153, 390, '#ffffff', 3);

  // tall pine (its snow is a difference) + smaller pines
  pine(ctx, 516, 442, 1.85, '#2f5d4a', !d.pineSnow);
  pine(ctx, 44, 452, 1.25, '#2f5d4a', true);
  pine(ctx, 232, 430, 0.95, '#35705a', true);
  // ornaments on the small pine
  for (const [ox, oy, oc] of [[224, 392, PAL.coral], [242, 404, PAL.lemon], [230, 416, PAL.rose]]) {
    dot(ctx, ox, oy, 4.4, oc, 1.6);
  }
  lampPost(ctx, 272, 462, 0.95, true);
  // sled + logs
  ctx.save();
  ctx.translate(196, 458);
  line(ctx, -34, 12, 38, 12, PAL.woodDark, 4);
  ctx.beginPath();
  ctx.arc(42, 6, 8, -0.4, Math.PI * 0.9);
  ctx.strokeStyle = PAL.woodDark;
  ctx.lineWidth = 4;
  ctx.stroke();
  box(ctx, -30, -2, 62, 9, 4, PAL.coralDeep, 2.2);
  for (const lx of [-22, 0, 22]) line(ctx, lx, 7, lx, 12, INK, 3);
  ctx.restore();
  for (const [lx, ly] of [[500, 462], [524, 462], [512, 448]]) {
    dot(ctx, lx, ly, 11, '#c99a68', 2.4);
    circle(ctx, lx, ly, 5.5);
    ctx.strokeStyle = PAL.woodDark;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  if (d.footprints) {
    ctx.save();
    ctx.fillStyle = 'rgba(120,150,190,0.55)';
    const steps = [[218, 466], [240, 456], [262, 464], [284, 452], [304, 458]];
    steps.forEach(([fx, fy], i) => {
      ellipse(ctx, fx, fy, 7, 4.4, i % 2 ? 0.5 : -0.5);
      ctx.fill();
    });
    ctx.restore();
  }
  grain(ctx, 17);
}

// ----------------------------------------------------------- observatory
function paintObservatory(ctx, d, t) {
  skyGrad(ctx, W, H, [[0, '#191433'], [0.6, '#2c2154'], [1, '#453069']]);
  const rand = rng(101);
  for (let i = 0; i < 130; i++) {
    const sx = rand() * W;
    const sy = rand() * 380;
    ctx.save();
    ctx.globalAlpha = 0.4 + rand() * 0.6;
    dot(ctx, sx, sy, 0.8 + rand() * 1.6, '#efe9ff', 0.4);
    ctx.restore();
  }
  star4(ctx, 392, 66, 8, '#ffe9a8');
  star4(ctx, 66, 250, 7, '#cfc4ff');
  star4(ctx, 556, 238, 7, '#ffe9a8');

  // ringed planet (ring is a difference)
  glow(ctx, 118, 110, 86, 'rgba(180,150,255,0.7)', 0.5);
  if (!d.ring) {
    ctx.save();
    ellipse(ctx, 118, 118, 66, 17, -0.28);
    ctx.strokeStyle = PAL.rose;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.restore();
  }
  dot(ctx, 118, 110, 38, PAL.grape, 2.8);
  ctx.save();
  circle(ctx, 118, 110, 38);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (const by of [88, 104, 122]) ctx.fillRect(76, by, 84, 8);
  ctx.restore();
  if (!d.ring) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(40, 108, 156, 60);
    ctx.clip();
    ellipse(ctx, 118, 118, 66, 17, -0.28);
    ctx.strokeStyle = PAL.rose;
    ctx.lineWidth = 9;
    ctx.stroke();
    ellipse(ctx, 118, 118, 66, 17, -0.28);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  }
  dot(ctx, 104, 98, 7, 'rgba(255,255,255,0.5)', 1);
  // small spotted planet (spots are a difference)
  glow(ctx, 512, 96, 58, 'rgba(120,220,200,0.6)', 0.5);
  dot(ctx, 512, 96, 27, PAL.mint, 2.8);
  if (d.planetSpots) {
    dot(ctx, 500, 86, 6.4, PAL.mintDeep, 1.6);
    dot(ctx, 524, 104, 5, PAL.mintDeep, 1.6);
    dot(ctx, 508, 110, 4, PAL.mintDeep, 1.4);
  } else {
    dot(ctx, 502, 88, 5, 'rgba(255,255,255,0.45)', 1);
  }
  // comet (tail length is a difference)
  ctx.save();
  ctx.translate(164, 186);
  const tail = d.comet ? 118 : 66;
  const cg = ctx.createLinearGradient(0, 0, -tail, -tail * 0.42);
  cg.addColorStop(0, 'rgba(190,240,255,0.95)');
  cg.addColorStop(1, 'rgba(190,240,255,0)');
  ctx.beginPath();
  ctx.moveTo(6, -8);
  ctx.lineTo(-tail, -tail * 0.42 - 12);
  ctx.lineTo(-tail * 0.9, -tail * 0.42 + 16);
  ctx.lineTo(8, 10);
  ctx.closePath();
  ctx.fillStyle = cg;
  ctx.fill();
  glow(ctx, 0, 0, 34, 'rgba(190,240,255,0.95)', 0.8);
  dot(ctx, 0, 0, 13, '#dff6ff', 2.4);
  dot(ctx, -4, -4, 4, '#ffffff', 1);
  ctx.restore();
  // meteor (moves)
  const mx = d.meteor ? 330 : 262;
  const my = d.meteor ? 84 : 130;
  ctx.save();
  ctx.translate(mx, my);
  const mg = ctx.createLinearGradient(0, 0, 56, -30);
  mg.addColorStop(0, 'rgba(255,220,150,0.95)');
  mg.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(58, -34);
  ctx.lineTo(62, -22);
  ctx.lineTo(4, 7);
  ctx.closePath();
  ctx.fillStyle = mg;
  ctx.fill();
  dot(ctx, 0, 0, 8, '#ffe3a3', 2.2);
  ctx.restore();
  if (d.satellite) {
    ctx.save();
    ctx.translate(428, 160);
    ctx.rotate(-0.3);
    box(ctx, -11, -9, 22, 18, 4, '#cfd8e3', 2.4);
    box(ctx, -44, -7, 30, 14, 3, PAL.skyDeep, 2.2);
    box(ctx, 14, -7, 30, 14, 3, PAL.skyDeep, 2.2);
    line(ctx, -36, -7, -36, 7, 'rgba(255,255,255,0.6)', 2);
    line(ctx, -26, -7, -26, 7, 'rgba(255,255,255,0.6)', 2);
    line(ctx, 24, -7, 24, 7, 'rgba(255,255,255,0.6)', 2);
    line(ctx, 34, -7, 34, 7, 'rgba(255,255,255,0.6)', 2);
    dot(ctx, 0, 0, 4, PAL.coral, 1.6);
    ctx.restore();
  }

  // alien ground
  hills(ctx, 402, '#4a3a6e', [[70, -40], [300, -24], [470, -44]]);
  ctx.fillStyle = '#5a4780';
  ctx.fillRect(0, 438, W, H - 438);
  const crand = rng(113);
  ctx.fillStyle = 'rgba(30,20,55,0.4)';
  for (let i = 0; i < 16; i++) {
    ellipse(ctx, crand() * W, 446 + crand() * 40, 12 + crand() * 16, 4);
    ctx.fill();
  }

  // observatory dome + telescope
  shadow(ctx, 250, 444, 104, 0.2);
  box(ctx, 168, 330, 164, 108, 12, '#e8e2f4', 3);
  for (const ly of [362, 394]) line(ctx, 172, ly, 328, ly, 'rgba(67,48,43,0.25)', 2.4);
  ctx.beginPath();
  ctx.arc(250, 332, 84, Math.PI, 0);
  ctx.closePath();
  ink(ctx, PAL.grape, 3);
  ctx.save();
  ctx.beginPath();
  ctx.arc(250, 332, 84, Math.PI, 0);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(166, 248, 60, 88);
  ctx.restore();
  // dome slit + telescope poking out
  box(ctx, 236, 246, 30, 66, 12, '#241a3e', 2.6);
  ctx.save();
  ctx.translate(251, 282);
  ctx.rotate(-0.62);
  box(ctx, -11, -74, 22, 74, 9, '#cfd8e3', 2.6);
  box(ctx, -13, -84, 26, 16, 6, PAL.gold, 2.4);
  box(ctx, -11, -30, 22, 9, 3, PAL.coral, 2);
  ctx.restore();
  windowRect(ctx, 192, 356, 34, 40, true, PAL.grape);
  box(ctx, 272, 368, 38, 70, 16, '#5a4780', 2.8);
  windowRound(ctx, 291, 390, 9, true);
  dot(ctx, 282, 414, 3.4, PAL.gold, 1.4);
  // main dish; a second small dish is a difference
  const dish = (dx, dy, s) => {
    ctx.save();
    ctx.translate(dx, dy);
    ctx.scale(s, s);
    line(ctx, 0, 26, 0, 2, INK, 4.4);
    ctx.beginPath();
    ctx.arc(0, -6, 26, Math.PI * 0.08, Math.PI * 0.92);
    ctx.quadraticCurveTo(0, 8, -26, -6 + 26 * Math.sin(Math.PI * 0.08));
    ctx.closePath();
    ink(ctx, '#e8e2f4', 2.6);
    line(ctx, 0, -2, 14, -22, INK, 2.6);
    dot(ctx, 15, -23, 4, PAL.coral, 1.8);
    ctx.restore();
  };
  dish(150, 330, 1);
  if (d.dish) dish(192, 258, 0.72);

  // rocket on its pad (window count is a difference)
  shadow(ctx, 478, 452, 58, 0.2);
  box(ctx, 424, 440, 108, 14, 6, '#8a94a6', 2.4);
  ctx.save();
  ctx.translate(478, 440);
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.quadraticCurveTo(-28, -96, 0, -140);
  ctx.quadraticCurveTo(28, -96, 26, 0);
  ctx.closePath();
  ink(ctx, '#fdf6ec', 3);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = PAL.coral;
  ctx.fillRect(-28, -140, 56, 34);
  ctx.fillStyle = PAL.sky;
  ctx.fillRect(-28, -34, 56, 12);
  ctx.restore();
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 24, -46);
    ctx.quadraticCurveTo(dir * 48, -22, dir * 44, 2);
    ctx.lineTo(dir * 24, 2);
    ctx.closePath();
    ink(ctx, PAL.coral, 2.6);
  }
  const wins = d.rocketWindows ? [-84, -52] : [-84, -60, -36];
  for (const wy of wins) windowRound(ctx, 0, wy, 9.5, true);
  ctx.restore();
  // fuel hose + crates
  ctx.beginPath();
  ctx.moveTo(452, 438);
  ctx.quadraticCurveTo(420, 420, 404, 444);
  ctx.strokeStyle = PAL.apricot;
  ctx.lineWidth = 5;
  ctx.stroke();
  box(ctx, 382, 420, 34, 26, 5, PAL.wood, 2.4);
  star4(ctx, 399, 433, 8, PAL.lemon);

  // astronaut with a badge (badge shape is a difference)
  ctx.save();
  ctx.translate(356, 440);
  shadow(ctx, 0, 26, 30, 0.2);
  box(ctx, -22, -38, 16, 34, 7, '#cfd8e3', 2.4); // backpack
  box(ctx, -13, -34, 27, 40, 11, '#fdf6ec', 2.8); // suit
  box(ctx, -12, 4, 10, 22, 5, '#fdf6ec', 2.4);
  box(ctx, 3, 4, 10, 22, 5, '#fdf6ec', 2.4);
  box(ctx, -14, 22, 14, 8, 4, PAL.coral, 2.2);
  box(ctx, 1, 22, 14, 8, 4, PAL.coral, 2.2);
  ctx.beginPath(); // waving arm
  ctx.moveTo(13, -26);
  ctx.quadraticCurveTo(30, -38, 34, -54);
  ctx.strokeStyle = '#fdf6ec';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  dot(ctx, 35, -56, 7, PAL.coral, 2.2);
  ctx.beginPath(); // resting arm
  ctx.moveTo(-12, -24);
  ctx.quadraticCurveTo(-24, -12, -22, 2);
  ctx.strokeStyle = '#fdf6ec';
  ctx.lineWidth = 11;
  ctx.stroke();
  dot(ctx, -22, 5, 6.4, PAL.coral, 2.2);
  dot(ctx, 0, -52, 19, '#fdf6ec', 2.8); // helmet
  dot(ctx, 0, -52, 14, '#9fd4f0', 2.2);
  dot(ctx, -4, -54, 5.4, '#f2c9a0', 1.6);
  dot(ctx, 5, -54, 5.4, '#f2c9a0', 1.6);
  ctx.beginPath();
  ctx.arc(0, -46, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  if (d.badge) heart(ctx, 0, -16, 0.85, PAL.coral);
  else star4(ctx, 0, -16, 9, PAL.gold);
  box(ctx, -9, -4, 18, 8, 3, PAL.mint, 1.8);
  ctx.restore();

  // alien plants (one changes colour) + crystals
  const plant = (px, py, s, c) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(s, s);
    for (const dir of [-1, 0, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dir * 16, -26, dir * 22, -44 + Math.abs(dir) * 8);
      ctx.strokeStyle = c;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.stroke();
      dot(ctx, dir * 22, -46 + Math.abs(dir) * 8, 6.4, c, 2);
    }
    ctx.restore();
  };
  plant(84, 458, 1, d.plant ? PAL.rose : PAL.mint);
  plant(140, 466, 0.72, PAL.grape);
  plant(548, 462, 0.85, PAL.sky);
  for (const [cx, cy, cs, cc] of [[196, 462, 1, PAL.rose], [318, 468, 0.7, PAL.sky]]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(cs, cs);
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(11, -8);
    ctx.lineTo(6, 4);
    ctx.lineTo(-7, 4);
    ctx.lineTo(-12, -10);
    ctx.closePath();
    ink(ctx, cc, 2.4);
    line(ctx, 0, -30, 0, 4, 'rgba(255,255,255,0.7)', 2);
    ctx.restore();
  }
  grain(ctx, 19);
}

// --------------------------------------------------------------- library
function paintLibrary(ctx, d, t) {
  skyGrad(ctx, W, H, [[0, '#3a2a4a'], [0.7, '#4a3560'], [1, '#5a4068']]);
  // tall arched window with night sky + curtain (curtain colour differs)
  box(ctx, 448, 44, 118, 196, 52, '#241a3e', 3.4);
  const wrand = rng(127);
  for (let i = 0; i < 26; i++) {
    dot(ctx, 462 + wrand() * 90, 60 + wrand() * 150, 1.5, '#efe9ff', 0.4);
  }
  dot(ctx, 536, 88, 15, '#fdf3d0', 2.2);
  line(ctx, 507, 48, 507, 236, INK, 3);
  line(ctx, 452, 142, 562, 142, INK, 3);
  const curtainCol = d.curtain ? PAL.mintDeep : PAL.coralDeep;
  for (const dir of [0, 1]) {
    const cx0 = dir ? 566 : 448;
    const cx1 = dir ? 528 : 486;
    ctx.beginPath();
    ctx.moveTo(cx0, 40);
    ctx.lineTo(cx1, 40);
    ctx.quadraticCurveTo(cx1 + (dir ? 12 : -12), 140, cx1 + (dir ? 6 : -6), 246);
    ctx.lineTo(cx0, 246);
    ctx.closePath();
    ink(ctx, curtainCol, 2.6);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let i = 0; i < 3; i++) ctx.fillRect(Math.min(cx0, cx1) + 6 + i * 12, 40, 5, 210);
    ctx.restore();
  }
  line(ctx, 440, 38, 574, 38, PAL.gold, 5);

  // clock (hands move)
  glow(ctx, 298, 96, 62, 'rgba(255,225,160,0.7)', 0.4);
  dot(ctx, 298, 96, 40, '#fdf3e3', 3.2);
  dot(ctx, 298, 96, 33, '#fffaf0', 1.6);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line(ctx, 298 + Math.cos(a) * 27, 96 + Math.sin(a) * 27, 298 + Math.cos(a) * 31, 96 + Math.sin(a) * 31, INK, 2.2);
  }
  const hourA = d.clock ? -0.5 : -2.2;
  const minA = d.clock ? 2.4 : 0.6;
  line(ctx, 298, 96, 298 + Math.cos(hourA) * 17, 96 + Math.sin(hourA) * 17, INK, 4.4);
  line(ctx, 298, 96, 298 + Math.cos(minA) * 25, 96 + Math.sin(minA) * 25, INK, 3);
  dot(ctx, 298, 96, 4, PAL.coralDeep, 1.6);
  star4(ctx, 298, 44, 9, PAL.gold);

  // bookshelves left + centre
  const shelf = (sx, sy, sw, rows, seed, diffRow = -1) => {
    box(ctx, sx, sy, sw, rows * 62 + 16, 8, '#6e4630', 3);
    const rand = rng(seed);
    const cols = [PAL.coral, PAL.apricot, PAL.lemon, PAL.mint, PAL.sky, PAL.grape, PAL.rose, '#8a5a3b'];
    for (let row = 0; row < rows; row++) {
      const baseY = sy + 14 + row * 62;
      let bx = sx + 10;
      let bookIndex = 0;
      while (bx < sx + sw - 24) {
        const bw = 13 + rand() * 9;
        const bh = 40 + rand() * 9;
        let col = cols[Math.floor(rand() * cols.length)];
        if (row === diffRow && bookIndex === 3) col = d.spine ? PAL.sky : PAL.coral;
        box(ctx, bx, baseY + 50 - bh, bw, bh, 3, col, 2);
        line(ctx, bx + 3, baseY + 50 - bh + 8, bx + bw - 3, baseY + 50 - bh + 8, 'rgba(255,246,233,0.75)', 2.4);
        if (rand() > 0.72) dot(ctx, bx + bw / 2, baseY + 50 - bh + 20, 3, 'rgba(255,246,233,0.8)', 1);
        bx += bw + 3;
        bookIndex++;
      }
      box(ctx, sx + 6, baseY + 50, sw - 12, 8, 3, '#8a5a3b', 2);
    }
  };
  shelf(24, 52, 168, 4, 131, 1);
  shelf(216, 160, 164, 3, 137);
  // ladder against the left shelf
  ctx.save();
  ctx.translate(196, 330);
  ctx.rotate(0.16);
  line(ctx, -14, 0, -14, -252, PAL.wood, 6);
  line(ctx, 14, 0, 14, -252, PAL.wood, 6);
  for (let i = 0; i < 7; i++) line(ctx, -14, -24 - i * 34, 14, -24 - i * 34, PAL.woodDark, 5);
  ctx.restore();

  // floating candles (one goes out) + sparkles (extra appear)
  const candle = (cx, cy, lit) => {
    const bob = Math.sin(t * 1.4 + cx) * 3;
    ctx.save();
    ctx.translate(cx, cy + bob);
    if (lit) glow(ctx, 0, -20, 36, 'rgba(255,205,110,0.95)', 0.75);
    box(ctx, -7, -8, 14, 30, 5, '#fdf3e3', 2.4);
    line(ctx, -7, 2, 7, 2, 'rgba(67,48,43,0.3)', 2);
    if (lit) {
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.quadraticCurveTo(7, -18, 0, -12);
      ctx.quadraticCurveTo(-7, -18, 0, -30);
      ink(ctx, PAL.apricot, 2);
      dot(ctx, 0, -18, 3, PAL.lemon, 1);
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.quadraticCurveTo(5, -20, 0, -27);
      ctx.strokeStyle = 'rgba(220,220,230,0.8)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    ctx.restore();
  };
  candle(416, 120, true);
  candle(470, 216, !d.candle);
  candle(96, 356, true);
  const sparkles = [[386, 92], [428, 152], [404, 128]];
  const extraSparkles = [[366, 118], [446, 104], [420, 84]];
  for (const [sx, sy] of sparkles) star4(ctx, sx, sy, 7, PAL.lemon);
  if (d.sparkles) for (const [sx, sy] of extraSparkles) star4(ctx, sx, sy, 7, PAL.rose);

  // floating book (drifts)
  const fbx = d.floatBook ? 188 : 140;
  const fby = d.floatBook ? 262 : 310;
  ctx.save();
  ctx.translate(fbx, fby + Math.sin(t * 1.8) * 4);
  ctx.rotate(d.floatBook ? 0.18 : -0.1);
  glow(ctx, 0, 0, 52, 'rgba(180,150,255,0.8)', 0.5);
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.quadraticCurveTo(-26, -16, -44, -8);
  ctx.lineTo(-44, 16);
  ctx.quadraticCurveTo(-24, 8, 0, 16);
  ctx.quadraticCurveTo(24, 8, 44, 16);
  ctx.lineTo(44, -8);
  ctx.quadraticCurveTo(26, -16, 0, -6);
  ctx.closePath();
  ink(ctx, '#fffaf0', 2.6);
  line(ctx, 0, -6, 0, 16, INK, 2.2);
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(dir * 8, -2 + i * 6);
      ctx.quadraticCurveTo(dir * 22, -6 + i * 6, dir * 36, -2 + i * 6);
      ctx.strokeStyle = 'rgba(67,48,43,0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  star4(ctx, 0, -26, 8, PAL.grape);
  ctx.restore();

  // rug + crystal on its stand (crystal colour differs) + key
  ellipse(ctx, 298, 458, 210, 30);
  ink(ctx, '#7a4a6e', 2.6);
  ellipse(ctx, 298, 458, 168, 22);
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ellipse(ctx, 298, 458, 110, 14);
  ctx.strokeStyle = 'rgba(255,246,233,0.5)';
  ctx.stroke();
  shadow(ctx, 298, 452, 46, 0.2);
  box(ctx, 272, 420, 52, 30, 6, '#6e4630', 2.6);
  box(ctx, 264, 410, 68, 14, 6, '#8a5a3b', 2.6);
  const crystalCol = d.crystal ? PAL.rose : PAL.sky;
  glow(ctx, 298, 378, 62, d.crystal ? 'rgba(242,139,180,0.85)' : 'rgba(120,200,255,0.85)', 0.55);
  ctx.beginPath();
  ctx.moveTo(298, 330);
  ctx.lineTo(322, 372);
  ctx.lineTo(310, 412);
  ctx.lineTo(286, 412);
  ctx.lineTo(274, 372);
  ctx.closePath();
  ink(ctx, crystalCol, 2.8);
  line(ctx, 298, 330, 298, 412, 'rgba(255,255,255,0.75)', 2.4);
  line(ctx, 274, 372, 322, 372, 'rgba(255,255,255,0.55)', 2);
  star4(ctx, 268, 348, 7, '#ffffff');
  star4(ctx, 330, 388, 6, '#ffffff');
  if (d.key) {
    ctx.save();
    ctx.translate(96, 442);
    ctx.rotate(-0.5);
    circle(ctx, -14, 0, 10);
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 5.4;
    ctx.stroke();
    line(ctx, -5, 0, 26, 0, PAL.gold, 5.4);
    line(ctx, 18, 0, 18, 11, PAL.gold, 5);
    line(ctx, 26, 0, 26, 14, PAL.gold, 5);
    ctx.restore();
  }

  // owl on a perch (eyes close) + globe + potion bottles
  line(ctx, 470, 372, 556, 372, PAL.woodDark, 6);
  ctx.save();
  ctx.translate(512, 330);
  ellipse(ctx, 0, 12, 26, 32);
  ink(ctx, '#a87a52', 2.8);
  ellipse(ctx, 0, 20, 16, 21);
  ink(ctx, '#f2ddba', 2.2);
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 22, -2);
    ctx.quadraticCurveTo(dir * 32, 18, dir * 20, 34);
    ctx.quadraticCurveTo(dir * 14, 16, dir * 16, 2);
    ctx.closePath();
    ink(ctx, '#8a5f3d', 2.2);
  }
  dot(ctx, 0, -24, 21, '#a87a52', 2.8);
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 14, -38);
    ctx.lineTo(dir * 20, -52);
    ctx.lineTo(dir * 6, -42);
    ctx.closePath();
    ink(ctx, '#8a5f3d', 2.2);
    dot(ctx, dir * 8, -26, 8.4, '#ffffff', 2);
    if (d.owlEyes) line(ctx, dir * 8 - 5, -26, dir * 8 + 5, -26, INK, 2.6);
    else dot(ctx, dir * 8, -26, 3.6, INK, 1.2);
  }
  ctx.beginPath();
  ctx.moveTo(-5, -16);
  ctx.lineTo(5, -16);
  ctx.lineTo(0, -9);
  ctx.closePath();
  ink(ctx, PAL.apricot, 1.8);
  line(ctx, -8, 42, -8, 48, PAL.apricot, 3.4);
  line(ctx, 8, 42, 8, 48, PAL.apricot, 3.4);
  ctx.restore();
  // globe
  shadow(ctx, 428, 462, 34, 0.18);
  box(ctx, 404, 448, 48, 12, 5, PAL.woodDark, 2.4);
  line(ctx, 428, 448, 428, 428, PAL.woodDark, 5);
  dot(ctx, 428, 402, 27, PAL.sky, 2.8);
  ctx.save();
  circle(ctx, 428, 402, 27);
  ctx.clip();
  ctx.fillStyle = PAL.mint;
  ellipse(ctx, 416, 392, 13, 9, -0.4);
  ctx.fill();
  ellipse(ctx, 440, 412, 11, 8, 0.5);
  ctx.fill();
  ellipse(ctx, 424, 420, 7, 5, 0.2);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(428, 402, 31, Math.PI * 0.25, Math.PI * 1.15);
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 3.4;
  ctx.stroke();
  // potion bottles on a side table
  box(ctx, 36, 412, 92, 12, 5, '#6e4630', 2.4);
  line(ctx, 48, 424, 44, 462, PAL.woodDark, 5);
  line(ctx, 116, 424, 120, 462, PAL.woodDark, 5);
  const potion = (px, c, hgt) => {
    box(ctx, px - 4, 412 - hgt - 12, 8, 14, 3, '#d8c9a8', 2);
    ctx.beginPath();
    ctx.moveTo(px - 4, 412 - hgt);
    ctx.quadraticCurveTo(px - 15, 412 - hgt + 12, px - 13, 412);
    ctx.lineTo(px + 13, 412);
    ctx.quadraticCurveTo(px + 15, 412 - hgt + 12, px + 4, 412 - hgt);
    ctx.closePath();
    ink(ctx, c, 2.4);
    dot(ctx, px - 5, 400, 3, 'rgba(255,255,255,0.75)', 1);
    dot(ctx, px + 4, 406, 2.2, 'rgba(255,255,255,0.75)', 1);
  };
  potion(58, PAL.mint, 34);
  potion(86, PAL.rose, 44);
  potion(112, PAL.sky, 28);
  // library cat (wakes up)
  cat(ctx, 196, 452, 1.0, '#5a4a72', { tailUp: true, eyesOpen: !!d.catEyes });
  grain(ctx, 23);
}

const PAINTERS = {
  bakery: paintBakery,
  garden: paintGarden,
  lighthouse: paintLighthouse,
  cabin: paintCabin,
  observatory: paintObservatory,
  library: paintLibrary,
};

// Draw one panel: clip to its rounded frame, paint the scene, and return
// nothing — markers and HUD are the main loop's job.
export function paintScene(ctx, levelId, changed, t) {
  const painter = PAINTERS[levelId];
  const flags = {};
  if (changed) for (const diff of DIFFS[levelId]) flags[diff.id] = true;
  ctx.save();
  rr(ctx, 0, 0, W, H, 18);
  ctx.clip();
  painter(ctx, flags, t);
  ctx.restore();
}
