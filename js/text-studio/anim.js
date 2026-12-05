/* Animation primitives for the text studio.
 *
 * A preset names a primitive and supplies parameters. The primitive returns a
 * small transform state for one layout unit (character, word or line) at a
 * given progress. Keeping the maths here means the same 120 presets can be
 * re-timed, re-eased and re-styled without duplicating implementations.
 */

export const EASINGS = [
  { id: 'linear', label: 'Linear' },
  { id: 'easeOutQuad', label: 'Ease out quad' },
  { id: 'easeOutCubic', label: 'Ease out cubic' },
  { id: 'easeInOutCubic', label: 'Ease in-out cubic' },
  { id: 'easeOutQuart', label: 'Ease out quart' },
  { id: 'easeOutExpo', label: 'Ease out expo' },
  { id: 'easeOutBack', label: 'Overshoot' },
  { id: 'easeOutElastic', label: 'Elastic' },
  { id: 'easeOutBounce', label: 'Bounce' },
  { id: 'spring', label: 'Spring' }
];

const clamp01 = (value) => Math.min(1, Math.max(0, value));

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeOutElastic(t) {
  if (t === 0 || t === 1) return t;
  const c4 = (2 * Math.PI) / 3;
  return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
}

function easeOutBounce(t) {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (t < 1 / d1) return n1 * t * t;
  if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
  if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
  return n1 * (t -= 2.625 / d1) * t + 0.984375;
}

export const EASE_FNS = {
  linear: (t) => t,
  easeOutQuad: (t) => 1 - (1 - t) * (1 - t),
  easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
  easeInOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  easeOutQuart: (t) => 1 - Math.pow(1 - t, 4),
  easeOutExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  easeOutBack,
  easeOutElastic,
  easeOutBounce,
  spring: (t) => 1 - Math.cos(t * Math.PI * 1.5) * Math.exp(-6 * t)
};

export function ease(name, t) {
  const fn = EASE_FNS[name] || EASE_FNS.easeOutCubic;
  return fn(clamp01(t));
}

const DIRECTIONS = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0]
};

function dirVector(direction) {
  return DIRECTIONS[direction] || DIRECTIONS.up;
}

function noise(seed) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/* Return the transform for one unit at raw progress `p` (0..1). `t` is local
 * animation time in seconds and is only used by looping primitives. */
export function unitState(primitive, p, t, index, count, a) {
  const state = {
    alpha: 1,
    dx: 0,
    dy: 0,
    sx: 1,
    sy: 1,
    rot: 0,
    blur: 0,
    skewX: 0,
    skewY: 0,
    glow: 0,
    rgb: 0,
    extrude: 0,
    shine: 0,
    sparkle: 0,
    flash: 0,
    decode: 0,
    cursor: false,
    clip: null
  };
  const pp = clamp01(p);
  const q = ease(a.easing, pp);
  const [ux, uy] = dirVector(a.direction);
  const distance = Number(a.distance) || 0;
  const fromScale = Number.isFinite(Number(a.fromScale)) ? Number(a.fromScale) : 0.6;
  const toScale = Number.isFinite(Number(a.toScale)) ? Number(a.toScale) : 1;

  switch (primitive) {
    case 'fade':
      state.alpha = a.reverse ? 1 - q : q;
      break;
    case 'slide':
      state.dx = ux * (1 - q) * distance;
      state.dy = uy * (1 - q) * distance;
      state.alpha = Math.min(1, pp * 2.4);
      break;
    case 'zoom': {
      const scale = fromScale + (toScale - fromScale) * q;
      state.sx = scale;
      state.sy = scale;
      state.alpha = Math.min(1, pp * 2);
      break;
    }
    case 'smooth':
      state.dx = ux * (1 - q) * distance;
      state.dy = uy * (1 - q) * distance;
      state.sx = fromScale + (1 - fromScale) * q;
      state.sy = state.sx;
      state.alpha = q;
      break;
    case 'blur':
      state.blur = (1 - q) * (a.blur || 12);
      state.sx = 1 + (1 - q) * 0.12;
      state.sy = state.sx;
      state.alpha = Math.min(1, pp * 1.6);
      break;
    case 'float':
      state.dy = (1 - q) * distance + Math.sin(t * 2.1 + index * 0.7) * 6 * q;
      state.alpha = q;
      break;
    case 'scale':
      state.sx = fromScale + (1 - fromScale) * q;
      state.sy = state.sx;
      state.alpha = Math.min(1, pp * 1.8);
      break;
    case 'rise':
      state.dy = (1 - q) * distance;
      state.rot = (1 - q) * (a.rotate || 0);
      state.alpha = Math.min(1, pp * 1.8);
      break;
    case 'type':
      state.alpha = pp > 0.001 ? 1 : 0;
      state.cursor = Boolean(a.cursor) && pp < 1;
      break;
    case 'stagger':
      state.dx = ux * (1 - q) * distance;
      state.dy = uy * (1 - q) * distance;
      state.alpha = Math.min(1, pp * 2.4);
      break;
    case 'reveal':
      state.alpha = Math.min(1, pp * 3);
      state.dy = (1 - q) * distance * 0.35;
      break;
    case 'pop': {
      const scale = fromScale + (1 - fromScale) * easeOutBack(pp);
      state.sx = scale;
      state.sy = scale;
      state.alpha = Math.min(1, pp * 3);
      break;
    }
    case 'bounce':
      state.dy = -Math.abs(Math.sin(pp * Math.PI * 2.5)) * (1 - pp) * distance;
      state.alpha = Math.min(1, pp * 3);
      break;
    case 'elastic': {
      const scale = fromScale + (1 - fromScale) * easeOutElastic(pp);
      state.sx = scale;
      state.sy = scale;
      state.alpha = Math.min(1, pp * 2.5);
      break;
    }
    case 'roll':
      state.rot = (1 - q) * (a.rotate || 180);
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'flip':
      state.sx = Math.max(0.02, Math.abs(Math.cos((1 - q) * (Math.PI / 2))));
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'wave':
      state.dy = Math.sin(t * 3.6 + index * 0.62) * distance;
      state.rot = Math.sin(t * 2.2 + index * 0.4) * 2;
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'cascade':
      state.dy = (1 - q) * distance;
      state.rot = (1 - q) * (a.rotate || 0);
      state.alpha = Math.min(1, pp * 2.2);
      break;
    case 'glitch': {
      const jitter = (1 - q) * distance;
      state.dx = (noise(index * 13.1 + Math.floor(t * 18)) - 0.5) * jitter;
      state.dy = (noise(index * 7.7 + Math.floor(t * 14)) - 0.5) * jitter * 0.35;
      state.rgb = 10 * (1 - q) + 2;
      state.alpha = Math.min(1, pp * 2.2);
      break;
    }
    case 'rgb':
      state.rgb = 7 + 5 * Math.abs(Math.sin(t * 9));
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'pixel': {
      const steps = 9;
      const stepped = Math.floor(pp * steps) / steps;
      state.sx = 0.65 + 0.35 * stepped;
      state.sy = state.sx;
      state.alpha = stepped > 0 ? 1 : 0;
      break;
    }
    case 'decode':
      state.decode = 1 - q;
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'scanline':
      state.alpha = 1;
      break;
    case 'flicker':
      state.alpha = Math.min(1, pp * 2) * (0.45 + 0.55 * Math.abs(Math.sin(t * 26 + index * 1.7)));
      state.glow = (a.glow || 12) * (0.4 + 0.6 * Math.abs(Math.sin(t * 18 + index)));
      break;
    case 'distort':
      state.skewX = Math.sin(t * 5.5 + index * 0.5) * 0.16;
      state.dx = Math.sin(t * 7 + index) * distance * 0.4;
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'neon':
      state.glow = a.glow || 24;
      state.alpha = Math.min(1, pp * 2);
      state.sx = 0.97 + 0.03 * q;
      state.sy = state.sx;
      break;
    case 'sweep':
      state.shine = (t * 0.55) % 1;
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'shine':
      state.shine = (t * 0.7) % 1;
      state.alpha = Math.min(1, pp * 1.8);
      break;
    case 'gold':
      state.shine = 0.5;
      state.glow = (a.glow || 10) * q;
      state.alpha = Math.min(1, pp * 1.8);
      break;
    case 'glowPulse':
      state.glow = (a.glow || 22) * (0.55 + 0.45 * Math.sin(t * 3));
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'laser':
      state.glow = 26;
      state.alpha = Math.min(1, pp * 3);
      break;
    case 'sparkle':
      state.sparkle = 1;
      state.glow = 12;
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'flash':
      state.flash = Math.max(0, 1 - pp * 2.5);
      state.alpha = pp > 0.02 ? 1 : 0;
      break;
    case 'flip3d': {
      const axis = a.axis === 'x' ? 'sy' : 'sx';
      state[axis] = Math.max(0.02, Math.abs(Math.cos((1 - q) * (Math.PI / 2))));
      state.alpha = Math.min(1, pp * 2);
      break;
    }
    case 'perspective':
      state.sx = 0.9 + 0.1 * q;
      state.sy = 0.9 + 0.1 * q;
      state.skewX = (1 - q) * 0.18;
      state.dx = ux * (1 - q) * distance;
      state.rot = (1 - q) * (a.rotate || 0);
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'rotateZ':
      state.rot = (1 - q) * (a.rotate || 25);
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'depth': {
      const scale = fromScale + (1 - fromScale) * q;
      state.sx = scale;
      state.sy = scale;
      state.blur = (1 - q) * (a.blur || 12);
      state.alpha = Math.min(1, pp * 1.8);
      break;
    }
    case 'layered':
      state.extrude = Math.round((1 - q) * (a.distance || 14));
      state.dx = (1 - q) * 8;
      state.dy = (1 - q) * 8;
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'extrude':
      state.extrude = Math.max(1, Math.round(q * (a.distance || 14)));
      state.alpha = Math.min(1, pp * 2.5);
      break;
    case 'float3d':
      state.dy = Math.sin(t * 2.4 + index * 0.6) * (a.distance || 12);
      state.sx = 1 + Math.sin(t * 1.8) * 0.02;
      state.sy = 1 - Math.sin(t * 1.8) * 0.02;
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'bounce3d':
      state.dy = -Math.abs(Math.sin(pp * Math.PI * 2.2)) * (1 - pp) * distance;
      state.sy = 1 - Math.abs(Math.sin(pp * Math.PI * 2.2)) * 0.12 * (1 - pp);
      state.alpha = Math.min(1, pp * 2.5);
      break;
    case 'tilt':
      state.rot = (1 - q) * (a.rotate || 10);
      state.skewX = (1 - q) * 0.22;
      state.dx = ux * (1 - q) * distance;
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'slam':
      state.dy = -(1 - q) * distance;
      state.sx = 1.16 - 0.16 * q;
      state.sy = state.sx;
      state.alpha = Math.min(1, pp * 4);
      break;
    case 'punch': {
      const scale = fromScale + (1 - fromScale) * easeOutCubic(pp);
      state.sx = scale;
      state.sy = scale;
      state.alpha = Math.min(1, pp * 4);
      break;
    }
    case 'shake':
      state.dx = Math.sin(t * 46 + index * 2) * distance;
      state.dy = Math.cos(t * 39 + index) * distance * 0.4;
      state.alpha = Math.min(1, pp * 3);
      break;
    case 'wiggle':
      state.rot = Math.sin(t * 8 + index * 0.8) * (a.rotate || 4);
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'swing':
      state.rot = Math.sin(t * 5) * (a.rotate || 10) * (1 - pp * 0.25);
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'rubber':
      state.sx = 1 + Math.sin(t * 9) * 0.09;
      state.sy = 1 - Math.sin(t * 9) * 0.09;
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'spin':
      state.rot = (1 - q) * (a.rotate || 300);
      state.sx = Math.max(0.05, q);
      state.sy = state.sx;
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'spiral':
      state.dx = Math.cos((1 - q) * Math.PI * 3) * distance * (1 - q);
      state.dy = Math.sin((1 - q) * Math.PI * 3) * distance * (1 - q);
      state.rot = (1 - q) * (a.rotate || 260);
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'liquid':
      state.skewX = (1 - q) * 0.3;
      state.sy = 0.6 + 0.4 * q;
      state.blur = (1 - q) * 8;
      state.alpha = Math.min(1, pp * 1.8);
      break;
    case 'path':
      state.dx = Math.sin((1 - q) * Math.PI) * distance;
      state.dy = (1 - q) * distance;
      state.rot = (1 - q) * (a.rotate || 0);
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'morph':
      state.sx = fromScale + (1 - fromScale) * q;
      state.sy = state.sx;
      state.rot = (1 - q) * (a.rotate || 0);
      state.blur = (1 - q) * 6;
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'ribbon':
      state.skewX = (1 - q) * 0.25;
      state.dx = ux * (1 - q) * distance;
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'stretch':
      if (a.axis === 'x') {
        state.sx = fromScale + (1 - fromScale) * q;
      } else {
        state.sy = fromScale + (1 - fromScale) * q;
      }
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'floatLetters':
      state.dy = Math.sin(t * 3 + index * 0.55) * distance;
      state.rot = Math.sin(t * 2.2 + index * 0.4) * 5;
      state.alpha = Math.min(1, pp * 2);
      break;
    case 'cinematic':
      state.sx = 1.06 - 0.06 * q;
      state.sy = state.sx;
      state.alpha = q;
      state.glow = (a.glow || 4) * q;
      break;
    case 'caption':
      state.dy = (1 - q) * distance;
      state.alpha = Math.min(1, pp * 2.5);
      break;
    case 'lowerThird':
      state.dx = -(1 - q) * distance;
      state.alpha = Math.min(1, pp * 2.5);
      break;
    case 'quote':
      state.dy = (1 - q) * distance * 0.4;
      state.blur = (1 - q) * 4;
      state.alpha = q;
      break;
    case 'logo':
      state.sx = fromScale + (1 - fromScale) * q;
      state.sy = state.sx;
      state.alpha = q;
      break;
    case 'countdown':
      state.sx = 1 + Math.sin((1 - q) * Math.PI) * 0.28;
      state.sy = state.sx;
      state.alpha = Math.min(1, pp * 3);
      break;
    case 'subscribe':
      state.sx = 0.82 + 0.18 * easeOutBack(pp);
      state.sy = state.sx;
      state.rot = Math.sin(pp * Math.PI * 2) * 4;
      state.alpha = Math.min(1, pp * 3);
      break;
    default:
      state.alpha = q;
  }

  /* Layer-level clip primitives are applied once per layer, not per unit. */
  if (primitive === 'reveal' || primitive === 'wipe' || primitive === 'brush' || primitive === 'handwriting') {
    state.clip = { type: primitive === 'reveal' ? 'wipe' : primitive, p: q, direction: a.direction };
  }
  if (primitive === 'scanline') state.clip = { type: 'band', p: q };
  if (primitive === 'laser') state.clip = { type: 'line', p: q };
  if (primitive === 'circle') state.clip = { type: 'circle', p: q };
  if (primitive === 'mask') state.clip = { type: 'mask', p: q };
  if (primitive === 'ribbon') state.clip = { type: 'ribbon', p: q };
  if (primitive === 'handwriting') state.clip = { type: 'wipe', p: q, direction: 'right' };

  return state;
}

/* Compute the timeline position for a unit and return its state. */
export function animationState(layer, time, unitIndex, unitCount) {
  const a = layer.animation;
  const entrance = Math.max(0.05, Number(a.duration) || 1);
  const exit = Math.max(0.05, entrance * 0.75);
  const hold = Math.max(0, Number(a.hold) || 0);
  const delay = Math.max(0, Number(a.delay) || 0);
  const stagger = Math.max(0, Number(a.stagger) || 0);
  const repeat = Math.max(1, Math.round(Number(a.repeat) || 1));
  const cycle = delay + entrance + hold + exit + Math.max(0, unitCount - 1) * stagger;
  let local = Math.max(0, time);
  if (a.loop) {
    /* Loop layer repeats forever for the whole timeline. */
    local = local % Math.max(0.1, cycle);
  } else if (repeat > 1) {
    /* Repeat N plays the animation N times, then leaves it on the final
       frame instead of looping for the rest of the timeline. */
    local = time < cycle * repeat ? local % Math.max(0.1, cycle) : cycle;
  } else {
    local = Math.min(local, cycle);
  }

  const unitDelay = delay + unitIndex * stagger;
  const pIn = clamp01((local - unitDelay) / entrance);
  const outStart = delay + entrance + hold + Math.max(0, unitCount - 1) * stagger;
  const pOut = clamp01((local - outStart) / exit);

  const inState = unitState(a.entrance, pIn, local, unitIndex, unitCount, a);
  const exitPrimitive = a.exit || 'fade';
  const outState = pOut > 0 ? unitState(exitPrimitive, pOut, local, unitIndex, unitCount, a) : null;

  if (!outState) return { ...inState, progress: pIn, outProgress: 0 };

  return {
    alpha: inState.alpha * (1 - outState.alpha * 0.85),
    dx: inState.dx + outState.dx,
    dy: inState.dy + outState.dy,
    sx: inState.sx * outState.sx,
    sy: inState.sy * outState.sy,
    rot: inState.rot + outState.rot,
    blur: Math.max(inState.blur, outState.blur),
    skewX: inState.skewX + outState.skewX,
    skewY: inState.skewY + outState.skewY,
    glow: Math.max(inState.glow, outState.glow),
    rgb: Math.max(inState.rgb, outState.rgb),
    extrude: Math.max(inState.extrude, outState.extrude),
    shine: inState.shine || outState.shine,
    sparkle: inState.sparkle || outState.sparkle,
    flash: Math.max(inState.flash, outState.flash),
    decode: Math.max(inState.decode, outState.decode),
    cursor: inState.cursor || outState.cursor,
    clip: inState.clip,
    progress: pIn,
    outProgress: pOut
  };
}

/* Progress for the layer as a whole, used by clip masks and guides. */
export function layerProgress(layer, time) {
  const state = animationState(layer, time, 0, 1);
  return state;
}
