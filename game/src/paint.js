// Twin Town — the painter's toolbox. Small canvas helpers every scene
// shares: rounded shapes with a soft ink outline, gradients, glows and
// the little characters (cat, owl, crab…) who live in the town.

import { INK, PAL } from './config.js';

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

export function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

// Fill the current path and give it the town's soft ink outline.
export function ink(ctx, fill, width = 2.4) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  ctx.strokeStyle = INK;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

export function box(ctx, x, y, w, h, r, fill, width = 2.4) {
  rr(ctx, x, y, w, h, r);
  ink(ctx, fill, width);
}

export function dot(ctx, x, y, r, fill, width = 2.2) {
  circle(ctx, x, y, r);
  ink(ctx, fill, width);
}

export function line(ctx, x1, y1, x2, y2, color, width = 2.4) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

export function skyGrad(ctx, w, h, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export function glow(ctx, x, y, r, color, alpha = 0.55) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  circle(ctx, x, y, r);
  ctx.fill();
  ctx.restore();
}

// Soft contact shadow so objects sit on the ground instead of floating.
export function shadow(ctx, x, y, rx, alpha = 0.18) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ellipse(ctx, x, y, rx, rx * 0.24);
  ctx.fillStyle = '#2b1d33';
  ctx.fill();
  ctx.restore();
}

export function cloud(ctx, x, y, s, fill = '#ffffff') {
  // One blobby outline (not overlapping circles, which read as scribble).
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-42, 14);
  ctx.quadraticCurveTo(-52, 14, -50, 2);
  ctx.quadraticCurveTo(-48, -12, -32, -12);
  ctx.quadraticCurveTo(-28, -30, -8, -30);
  ctx.quadraticCurveTo(8, -38, 20, -24);
  ctx.quadraticCurveTo(40, -26, 44, -8);
  ctx.quadraticCurveTo(56, 0, 48, 12);
  ctx.quadraticCurveTo(44, 18, 34, 16);
  ctx.lineTo(-30, 16);
  ctx.quadraticCurveTo(-38, 17, -42, 14);
  ctx.closePath();
  ink(ctx, fill, 2.4);
  ctx.restore();
}

export function star4(ctx, x, y, r, fill = PAL.lemon) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.38;
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ink(ctx, fill, 1.8);
}

export function heart(ctx, x, y, s, fill = PAL.coral) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.bezierCurveTo(-16, -4, -9, -16, 0, -7);
  ctx.bezierCurveTo(9, -16, 16, -4, 0, 10);
  ink(ctx, fill, 2);
  ctx.restore();
}

// A round window with cross bars; `lit` paints the warm lamplight.
export function windowRound(ctx, x, y, r, lit) {
  dot(ctx, x, y, r, lit ? '#ffe3a3' : '#7d94b8', 2.6);
  if (lit) glow(ctx, x, y, r * 2.1, 'rgba(255,205,110,0.85)', 0.5);
  line(ctx, x - r, y, x + r, y, INK, 2);
  line(ctx, x, y - r, x, y + r, INK, 2);
}

export function windowRect(ctx, x, y, w, h, lit, curtain = null) {
  box(ctx, x, y, w, h, 5, lit ? '#ffe3a3' : '#7d94b8', 2.6);
  if (lit) glow(ctx, x + w / 2, y + h / 2, w * 1.15, 'rgba(255,205,110,0.85)', 0.42);
  if (curtain) {
    ctx.save();
    rr(ctx, x, y, w, h, 5);
    ctx.clip();
    ctx.fillStyle = curtain;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w * 0.34, y);
    ctx.quadraticCurveTo(x + w * 0.2, y + h * 0.55, x + w * 0.3, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w * 0.66, y);
    ctx.quadraticCurveTo(x + w * 0.8, y + h * 0.55, x + w * 0.7, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  line(ctx, x + w / 2, y, x + w / 2, y + h, INK, 2);
  line(ctx, x, y + h / 2, x + w, y + h / 2, INK, 2);
}

// The town cat. `tailUp` flips the tail, `eyesOpen` blinks — both are
// favourite places to hide a difference.
export function cat(ctx, x, y, s, body, { tailUp = true, eyesOpen = true, stripes = true } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  shadow(ctx, 0, 16, 30, 0.16);
  // tail
  ctx.beginPath();
  if (tailUp) {
    ctx.moveTo(20, 8);
    ctx.quadraticCurveTo(38, 2, 34, -22);
  } else {
    ctx.moveTo(20, 10);
    ctx.quadraticCurveTo(40, 14, 44, 4);
  }
  ctx.strokeStyle = body;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // body + head
  ellipse(ctx, 0, 4, 26, 17);
  ink(ctx, body, 2.4);
  dot(ctx, -16, -12, 15, body, 2.4);
  // ears
  for (const dx of [-27, -6]) {
    ctx.beginPath();
    ctx.moveTo(dx, -20);
    ctx.lineTo(dx + 4, -33);
    ctx.lineTo(dx + 10, -21);
    ctx.closePath();
    ink(ctx, body, 2.2);
  }
  if (stripes) {
    for (const dx of [2, 11, 19]) line(ctx, dx, -9, dx - 2, 1, INK, 2.4);
  }
  // face
  if (eyesOpen) {
    dot(ctx, -21, -13, 2.2, INK, 0.8);
    dot(ctx, -11, -13, 2.2, INK, 0.8);
  } else {
    line(ctx, -24, -13, -18, -13, INK, 2);
    line(ctx, -14, -13, -8, -13, INK, 2);
  }
  ctx.beginPath();
  ctx.arc(-16, -7, 3.4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // paws
  ellipse(ctx, -14, 18, 8, 4.5);
  ink(ctx, body, 2);
  ellipse(ctx, 6, 18, 8, 4.5);
  ink(ctx, body, 2);
  ctx.restore();
}

export function bird(ctx, x, y, s, body, wingUp = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ellipse(ctx, 0, 0, 13, 9);
  ink(ctx, body, 2.2);
  dot(ctx, 11, -6, 7, body, 2.2);
  ctx.beginPath();
  ctx.moveTo(17, -7);
  ctx.lineTo(25, -4);
  ctx.lineTo(17, -1);
  ctx.closePath();
  ink(ctx, PAL.apricot, 1.8);
  dot(ctx, 13, -8, 1.8, INK, 0.6);
  ctx.beginPath();
  if (wingUp) {
    ctx.moveTo(-4, -2);
    ctx.quadraticCurveTo(-16, -18, -26, -14);
    ctx.quadraticCurveTo(-14, -2, -2, 4);
  } else {
    ctx.moveTo(-4, -2);
    ctx.quadraticCurveTo(-18, 2, -24, 10);
    ctx.quadraticCurveTo(-10, 8, -2, 4);
  }
  ctx.closePath();
  ink(ctx, body, 2);
  ctx.restore();
}

// Distant gull: two arcs, the classic. Count them — one may go missing.
export function gull(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.arc(-9, 0, 9, Math.PI * 1.08, Math.PI * 1.92);
  ctx.arc(9, 0, 9, Math.PI * 1.08, Math.PI * 1.92);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

export function pine(ctx, x, y, s, green = PAL.leafDark, snow = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  box(ctx, -4, -14, 8, 16, 3, PAL.woodDark, 2);
  const tiers = [[34, -16], [27, -42], [19, -66]];
  for (const [w, top] of tiers) {
    ctx.beginPath();
    ctx.moveTo(-w, top + 30);
    ctx.quadraticCurveTo(-w * 0.4, top + 16, 0, top);
    ctx.quadraticCurveTo(w * 0.4, top + 16, w, top + 30);
    ctx.quadraticCurveTo(0, top + 40, -w, top + 30);
    ctx.closePath();
    ink(ctx, green, 2.4);
    if (snow) {
      ctx.beginPath();
      ctx.moveTo(-w * 0.72, top + 24);
      ctx.quadraticCurveTo(0, top + 34, w * 0.72, top + 24);
      ctx.quadraticCurveTo(0, top + 30, -w * 0.72, top + 24);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
  }
  ctx.restore();
}

export function flower(ctx, x, y, s, petal, center = PAL.lemon) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  line(ctx, 0, 0, 0, 16, PAL.leafDark, 2.6);
  ellipse(ctx, -5, 10, 6, 3, -0.6);
  ink(ctx, PAL.leaf, 1.8);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    dot(ctx, Math.cos(a) * 7, Math.sin(a) * 7 - 4, 5.6, petal, 1.9);
  }
  dot(ctx, 0, -4, 4.4, center, 1.9);
  ctx.restore();
}

export function mushroom(ctx, x, y, s, cap, spots = 3) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  box(ctx, -6, -12, 12, 14, 5, '#fdf3e3', 2.2);
  ctx.beginPath();
  ctx.arc(0, -10, 17, Math.PI, 0);
  ctx.quadraticCurveTo(0, -2, -17, -10);
  ctx.closePath();
  ink(ctx, cap, 2.4);
  const spotAt = [[-8, -17], [3, -22], [9, -13], [-2, -13], [12, -19]];
  for (let i = 0; i < Math.min(spots, spotAt.length); i++) {
    dot(ctx, spotAt[i][0], spotAt[i][1], 2.8, '#ffffff', 1.2);
  }
  ctx.restore();
}

export function lampPost(ctx, x, y, s, lit = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  shadow(ctx, 0, 2, 16, 0.16);
  line(ctx, 0, 0, 0, -86, INK, 5);
  box(ctx, -9, -4, 18, 6, 3, INK, 1.6);
  if (lit) glow(ctx, 0, -98, 44, 'rgba(255,214,120,0.9)', 0.65);
  dot(ctx, 0, -98, 11, lit ? '#ffe9b0' : '#cfd8e3', 2.6);
  ctx.beginPath();
  ctx.moveTo(-14, -106);
  ctx.lineTo(0, -120);
  ctx.lineTo(14, -106);
  ctx.closePath();
  ink(ctx, PAL.coralDeep, 2.2);
  ctx.restore();
}
