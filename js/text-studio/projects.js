/* Project persistence for the text studio.
 *
 * Projects are ordinary JSON. The same object is used for localStorage,
 * autosave, the JSON download and the JSON import, so a saved project can be
 * reopened months later without a server or an account.
 */

import { createDefaultProject, createLayer, defaultStyle, defaultAnimation } from './render.js';

export const AUTOSAVE_KEY = 'letitedit:text-studio:autosave';
export const PROJECTS_KEY = 'letitedit:text-studio:projects';
export const PROJECT_VERSION = 1;

function clamp(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function cleanText(value) {
  return String(value == null ? '' : value).slice(0, 2000);
}

function cleanColor(value, fallback) {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, 64) : fallback;
}

function sanitizeStyle(raw) {
  const base = defaultStyle();
  const input = raw && typeof raw === 'object' ? raw : {};
  const style = {
    ...base,
    ...input,
    font: typeof input.font === 'string' ? input.font.slice(0, 80) : base.font,
    weight: clamp(input.weight, 100, 900, base.weight),
    size: clamp(input.size, 6, 600, base.size),
    letterSpacing: clamp(input.letterSpacing, -40, 200, base.letterSpacing),
    lineHeight: clamp(input.lineHeight, 0.6, 3, base.lineHeight),
    align: ['left', 'center', 'right'].includes(input.align) ? input.align : base.align,
    uppercase: Boolean(input.uppercase),
    italic: Boolean(input.italic),
    color: cleanColor(input.color, base.color),
    gradient: {
      ...base.gradient,
      ...(input.gradient || {}),
      enabled: Boolean(input.gradient && input.gradient.enabled),
      from: cleanColor(input.gradient && input.gradient.from, base.gradient.from),
      via: cleanColor(input.gradient && input.gradient.via, base.gradient.via),
      to: cleanColor(input.gradient && input.gradient.to, base.gradient.to),
      angle: clamp(input.gradient && input.gradient.angle, 0, 360, base.gradient.angle)
    },
    stroke: {
      ...base.stroke,
      ...(input.stroke || {}),
      width: clamp(input.stroke && input.stroke.width, 0, 40, base.stroke.width),
      color: cleanColor(input.stroke && input.stroke.color, base.stroke.color)
    },
    shadow: {
      ...base.shadow,
      ...(input.shadow || {}),
      blur: clamp(input.shadow && input.shadow.blur, 0, 120, base.shadow.blur),
      x: clamp(input.shadow && input.shadow.x, -60, 60, base.shadow.x),
      y: clamp(input.shadow && input.shadow.y, -60, 60, base.shadow.y),
      color: cleanColor(input.shadow && input.shadow.color, base.shadow.color)
    },
    glow: {
      ...base.glow,
      ...(input.glow || {}),
      blur: clamp(input.glow && input.glow.blur, 0, 120, base.glow.blur),
      color: cleanColor(input.glow && input.glow.color, base.glow.color)
    },
    background: {
      ...base.background,
      ...(input.background || {}),
      enabled: Boolean(input.background && input.background.enabled),
      color: cleanColor(input.background && input.background.color, base.background.color),
      radius: clamp(input.background && input.background.radius, 0, 200, base.background.radius),
      padding: clamp(input.background && input.background.padding, 0, 200, base.background.padding)
    }
  };
  return style;
}

function sanitizeAnimation(raw) {
  const base = defaultAnimation();
  const input = raw && typeof raw === 'object' ? raw : {};
  return {
    ...base,
    ...input,
    presetId: typeof input.presetId === 'string' ? input.presetId.slice(0, 80) : base.presetId,
    entrance: typeof input.entrance === 'string' ? input.entrance.slice(0, 40) : base.entrance,
    exit: typeof input.exit === 'string' ? input.exit.slice(0, 40) : base.exit,
    unit: ['all', 'char', 'word', 'line'].includes(input.unit) ? input.unit : base.unit,
    duration: clamp(input.duration, 0.05, 8, base.duration),
    delay: clamp(input.delay, 0, 8, base.delay),
    stagger: clamp(input.stagger, 0, 1, base.stagger),
    easing: typeof input.easing === 'string' ? input.easing.slice(0, 40) : base.easing,
    direction: ['up', 'down', 'left', 'right'].includes(input.direction) ? input.direction : base.direction,
    distance: clamp(input.distance, 0, 600, base.distance),
    fromScale: clamp(input.fromScale, 0.01, 4, base.fromScale),
    toScale: clamp(input.toScale, 0.01, 4, base.toScale),
    rotate: clamp(input.rotate, -1080, 1080, base.rotate),
    blur: clamp(input.blur, 0, 100, base.blur),
    glow: clamp(input.glow, 0, 100, base.glow),
    bounce: clamp(input.bounce, 0, 4, base.bounce),
    loop: Boolean(input.loop),
    repeat: clamp(input.repeat, 1, 30, base.repeat),
    hold: clamp(input.hold, 0, 20, base.hold),
    reverse: Boolean(input.reverse),
    axis: input.axis === 'x' ? 'x' : 'y',
    scramble: Boolean(input.scramble),
    cursor: Boolean(input.cursor)
  };
}

function sanitizeLayer(raw, index) {
  const base = createLayer('TEXT ' + (index + 1));
  const input = raw && typeof raw === 'object' ? raw : {};
  return {
    id: typeof input.id === 'string' && input.id ? input.id.slice(0, 64) : base.id,
    name: typeof input.name === 'string' && input.name ? input.name.slice(0, 80) : base.name,
    text: cleanText(input.text),
    visible: input.visible === false ? false : true,
    x: clamp(input.x, -0.5, 1.5, base.x),
    y: clamp(input.y, -0.5, 1.5, base.y),
    width: clamp(input.width, 0.05, 1.6, base.width),
    rotation: clamp(input.rotation, -360, 360, base.rotation),
    opacity: clamp(input.opacity, 0, 1, base.opacity),
    style: sanitizeStyle(input.style),
    animation: sanitizeAnimation(input.animation)
  };
}

export function sanitizeProject(raw) {
  const base = createDefaultProject();
  const input = raw && typeof raw === 'object' ? raw : {};
  const layers = Array.isArray(input.layers)
    ? input.layers.slice(0, 20).map((layer, index) => sanitizeLayer(layer, index))
    : base.layers;
  const finalLayers = layers.length ? layers : base.layers;
  const background = input.background && typeof input.background === 'object' ? input.background : {};
  const type = ['solid', 'gradient', 'transparent', 'image', 'video'].includes(background.type)
    ? background.type
    : 'solid';
  return {
    version: PROJECT_VERSION,
    id: typeof input.id === 'string' ? input.id.slice(0, 64) : '',
    name: typeof input.name === 'string' && input.name ? input.name.slice(0, 80) : base.name,
    width: clamp(input.width, 64, 4096, base.width),
    height: clamp(input.height, 64, 4096, base.height),
    fps: clamp(input.fps, 1, 60, base.fps),
    duration: clamp(input.duration, 0.5, 30, base.duration),
    background: {
      type,
      color: cleanColor(background.color, '#0f172a'),
      from: cleanColor(background.from, '#0f172a'),
      to: cleanColor(background.to, '#1d4ed8'),
      angle: clamp(background.angle, 0, 360, 135),
      imageName: typeof background.imageName === 'string' ? background.imageName.slice(0, 160) : '',
      videoName: typeof background.videoName === 'string' ? background.videoName.slice(0, 160) : ''
    },
    layers: finalLayers,
    selectedId: finalLayers.some((layer) => layer.id === input.selectedId)
      ? input.selectedId
      : finalLayers[0].id
  };
}

export function cloneProject(project) {
  return sanitizeProject(JSON.parse(JSON.stringify(project)));
}

export function parseProjectJson(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new Error('That file is not valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object') throw new Error('That JSON does not contain a project.');
  if (!Array.isArray(parsed.layers)) throw new Error('The project JSON has no text layers.');
  return sanitizeProject(parsed);
}

export function projectToJson(project) {
  const clean = sanitizeProject(project);
  return JSON.stringify(clean, null, 2);
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (error) {
    return fallback;
  }
}

export function loadAutosave() {
  const raw = readJson(AUTOSAVE_KEY, null);
  if (!raw || typeof raw !== 'object') return null;
  try {
    return sanitizeProject(raw);
  } catch (error) {
    return null;
  }
}

export function saveAutosave(project) {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(sanitizeProject(project)));
    return true;
  } catch (error) {
    return false;
  }
}

export function clearAutosave() {
  try {
    localStorage.removeItem(AUTOSAVE_KEY);
  } catch (error) {
    /* Nothing to clear. */
  }
}

export function listProjects() {
  const raw = readJson(PROJECTS_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry) => entry && entry.project)
    .map((entry) => ({
      id: String(entry.id || ''),
      name: String(entry.name || 'Untitled project').slice(0, 80),
      updatedAt: Number(entry.updatedAt) || 0
    }))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getProject(id) {
  const raw = readJson(PROJECTS_KEY, []);
  if (!Array.isArray(raw)) return null;
  const entry = raw.find((item) => item && item.id === id);
  if (!entry) return null;
  return sanitizeProject(entry.project);
}

export function saveProject(project) {
  const list = readJson(PROJECTS_KEY, []);
  const entries = Array.isArray(list) ? list : [];
  const clean = sanitizeProject(project);
  const existing = entries.findIndex((entry) => entry && entry.id === project.id);
  const record = {
    id: existing >= 0 ? entries[existing].id : 'project-' + Date.now().toString(36),
    name: clean.name,
    updatedAt: Date.now(),
    project: clean
  };
  if (existing >= 0) entries[existing] = record;
  else entries.unshift(record);
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(entries.slice(0, 40)));
    return record.id;
  } catch (error) {
    throw new Error('The browser storage is full. Delete a saved project or export the JSON first.');
  }
}

export function deleteProject(id) {
  const list = readJson(PROJECTS_KEY, []);
  const entries = Array.isArray(list) ? list : [];
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(entries.filter((entry) => entry && entry.id !== id)));
  } catch (error) {
    /* Ignore: the list is already small. */
  }
}
