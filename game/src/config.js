// Twin Town — shared constants: stage geometry, palette and the level table.
// Every scene is painted into a panel of PANEL.w x PANEL.h logical pixels;
// the two panels are the same painting with a list of deliberate changes.

export const STAGE = { w: 1280, h: 720 };
export const PANEL = { w: 596, h: 492, y: 118, leftX: 28, rightX: 656 };
export const HUD_H = 102;

// One warm storybook palette for the whole town, so both panels always
// belong to the same picture and only the planted changes stand out.
export const INK = '#43302b';
export const CREAM = '#fff6e9';
export const PAL = {
  coral: '#ff6b5e', coralDeep: '#e04a3e', apricot: '#ffa94d', lemon: '#ffd93d',
  mint: '#5ec8a5', mintDeep: '#37967a', sky: '#5aa9e6', skyDeep: '#3a7cc4',
  grape: '#9b7ede', grapeDeep: '#7556b8', rose: '#f28bb4', wood: '#b07d4f',
  woodDark: '#7d5636', slate: '#8a94a6', paper: '#f5efe6', leaf: '#6db56a',
  leafDark: '#47824a', night: '#232946', gold: '#f4b942',
};

// Six stops around Twin Town. Difficulty rises three ways at once: more
// differences, denser scenes, and changes that shrink from "a whole lamp
// appeared" to "one stripe on the scarf changed colour".
export const LEVELS = [
  { id: 'bakery', name: 'Bakery Street', sub: 'Morning on Crumb Lane', time: 90, hints: 3, accent: PAL.apricot },
  { id: 'garden', name: 'Rain Garden', sub: 'After the shower', time: 100, hints: 3, accent: PAL.mint },
  { id: 'lighthouse', name: 'Lighthouse Bay', sub: 'Last light on the water', time: 110, hints: 3, accent: PAL.coral },
  { id: 'cabin', name: 'Snowy Cabin Night', sub: 'The town asleep under snow', time: 120, hints: 3, accent: PAL.sky },
  { id: 'observatory', name: 'Star Observatory', sub: 'Counting things that twinkle', time: 130, hints: 3, accent: PAL.grape },
  { id: 'library', name: 'Magic Library', sub: 'The last room in town', time: 150, hints: 3, accent: PAL.rose },
];

export const SCORE = {
  find: 100,          // base points per difference
  missPoints: -50,    // a wrong click costs points…
  missSeconds: 3,     // …and seconds, and the combo
  hintPoints: -150,   // a hint is bought with points, never with time
  hintCooldown: 12,   // seconds between hints
  comboWindow: 4,     // find again inside this window to grow the combo
  timeBonus: 10,      // points per second left when a level is cleared
  flawlessBonus: 300, // no wrong clicks
  noHintBonus: 200,   // no hints used
};

// Combo multiplier ladder: index is the current streak (capped).
export const COMBO_MULT = [1, 1, 1.2, 1.5, 2, 2.5, 3];

export function comboMult(streak) {
  return COMBO_MULT[Math.min(streak, COMBO_MULT.length - 1)];
}

export function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// Deterministic scatter (stars, snow, sprinkles): both panels must agree
// pixel for pixel except where a difference is planted, so every "random"
// decoration comes from a seeded generator, never Math.random.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
