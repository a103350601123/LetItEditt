/* Shared photo-to-video renderer.
 *
 * The browser preview and the export worker both call renderFrame(), so the
 * frame approved on screen is the frame that is encoded. The renderer knows
 * nothing about the DOM: it only needs a 2D context, a timeline and a lookup
 * function for decoded images. */

export const MOTION_OPTIONS = [
  { id: 'none', label: 'Still', hint: 'No movement' },
  { id: 'zoom-in', label: 'Zoom in', hint: 'Slowly move closer' },
  { id: 'zoom-out', label: 'Zoom out', hint: 'Start close, pull back' },
  { id: 'pan-left', label: 'Pan left', hint: 'Travel across the photo' },
  { id: 'pan-right', label: 'Pan right', hint: 'Travel across the photo' },
  { id: 'pan-up', label: 'Pan up', hint: 'Move upward' },
  { id: 'pan-down', label: 'Pan down', hint: 'Move downward' },
  { id: 'kenburns', label: 'Ken Burns', hint: 'Zoom and drift together' }
];

export const TRANSITION_OPTIONS = [
  { id: 'fade', label: 'Fade', hint: 'Dip through black' },
  { id: 'crossfade', label: 'Crossfade', hint: 'Blend one photo into the next' },
  { id: 'slide', label: 'Slide', hint: 'Push the next photo in' },
  { id: 'zoom', label: 'Zoom', hint: 'Zoom out and blend' },
  { id: 'wipe', label: 'Wipe', hint: 'Reveal across the frame' }
];

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number(value) || 0));
}

function photoDuration(photo) {
  return clamp(photo && photo.duration, 0.2, 60);
}

/**
 * Turn ordered photos into timed segments. Transitions overlap the two photos,
 * so the total duration is the sum of the clips minus each overlap. The overlap
 * is clamped to half of either neighbour, which keeps very short photos usable.
 */
export function buildTimeline(photos, transitionDuration = 0, transitionType = 'crossfade') {
  const list = Array.isArray(photos) ? photos : [];
  const requested = clamp(transitionDuration, 0, 3);
  const segments = [];
  let cursor = 0;

  for (let index = 0; index < list.length; index += 1) {
    const photo = list[index];
    const duration = photoDuration(photo);
    let overlap = 0;
    if (index > 0) {
      overlap = Math.min(requested, photoDuration(list[index - 1]) / 2, duration / 2);
    }
    const start = index === 0 ? 0 : Math.max(0, cursor - overlap);
    segments.push({
      index,
      photo,
      start,
      duration,
      transition: overlap,
      transitionType
    });
    cursor = start + duration;
  }

  return {
    segments,
    total: segments.length ? cursor : 0
  };
}

/** Locate the active photo and, when inside an overlap, the outgoing photo. */
export function locateFrame(timeline, time) {
  const segments = timeline.segments;
  if (!segments.length) return null;
  const total = Math.max(0.001, timeline.total);
  const at = clamp(time, 0, Math.max(0, total - 0.0001));

  /* Segments overlap during a transition, so more than one can cover this
     instant. The newest segment that has started is the one we are moving
     into, which is exactly the segment that owns the transition. */
  let active = segments[0];
  for (let index = 0; index < segments.length; index += 1) {
    if (at >= segments[index].start) active = segments[index];
  }

  const index = active.index;
  const localTime = Math.max(0, at - active.start);
  if (index > 0 && active.transition > 0 && localTime < active.transition) {
    const previous = segments[index - 1];
    return {
      index,
      segment: active,
      previous,
      localTime,
      previousTime: Math.max(0, at - previous.start),
      progress: clamp(localTime / active.transition, 0, 1)
    };
  }

  return {
    index,
    segment: active,
    previous: null,
    localTime,
    previousTime: 0,
    progress: 1
  };
}

/** Images that must be decoded for this instant (current + outgoing photo). */
export function neededPhotoIds(timeline, time) {
  const frame = locateFrame(timeline, time);
  if (!frame) return [];
  const ids = [frame.segment.photo.id];
  if (frame.previous && frame.previous.photo && frame.previous.photo.id !== frame.segment.photo.id) {
    ids.push(frame.previous.photo.id);
  }
  return ids;
}

function imageSize(image) {
  return {
    width: Number(image && (image.width || image.naturalWidth)) || 0,
    height: Number(image && (image.height || image.naturalHeight)) || 0
  };
}

function smooth(progress) {
  return progress * progress * (3 - 2 * progress);
}

function motionValues(motion, progress, contain) {
  const p = smooth(clamp(progress, 0, 1));
  let zoom = 1;
  let panX = 0;
  let panY = 0;

  switch (motion) {
    case 'zoom-in':
      zoom = 1 + 0.14 * p;
      break;
    case 'zoom-out':
      zoom = 1.14 - 0.14 * p;
      break;
    case 'pan-left':
      zoom = 1.12;
      panX = 0.04 - 0.08 * p;
      break;
    case 'pan-right':
      zoom = 1.12;
      panX = -0.04 + 0.08 * p;
      break;
    case 'pan-up':
      zoom = 1.12;
      panY = 0.04 - 0.08 * p;
      break;
    case 'pan-down':
      zoom = 1.12;
      panY = -0.04 + 0.08 * p;
      break;
    case 'kenburns':
      zoom = 1.06 + 0.12 * p;
      panX = -0.02 + 0.04 * p;
      panY = 0.015 - 0.03 * p;
      break;
    default:
      zoom = 1;
      break;
  }

  /* "Fit" keeps the whole photo visible. Any pan or zoom above 1:1 would
     crop the photo, so contained photos stay at their fitted size. */
  if (contain) {
    zoom = 1;
    panX = 0;
    panY = 0;
  }

  return { zoom, panX, panY };
}

function drawPhoto(context, image, photo, width, height, localTime) {
  const { width: imageWidth, height: imageHeight } = imageSize(image);
  if (!imageWidth || !imageHeight) {
    context.fillStyle = '#0f172a';
    context.fillRect(0, 0, width, height);
    return;
  }

  const contain = photo.fit === 'contain';
  const duration = photoDuration(photo);
  const progress = clamp(localTime / duration, 0, 1);
  const baseScale = contain
    ? Math.min(width / imageWidth, height / imageHeight)
    : Math.max(width / imageWidth, height / imageHeight);
  const { zoom, panX, panY } = motionValues(photo.motion, progress, contain);
  const drawWidth = imageWidth * baseScale * zoom;
  const drawHeight = imageHeight * baseScale * zoom;
  const x = (width - drawWidth) / 2 + panX * width;
  const y = (height - drawHeight) / 2 + panY * height;

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, x, y, drawWidth, drawHeight);
}

function withAlpha(context, alpha, draw) {
  const previous = context.globalAlpha;
  context.globalAlpha = previous * clamp(alpha, 0, 1);
  draw();
  context.globalAlpha = previous;
}

function drawZoom(context, image, photo, width, height, localTime, alpha, scale) {
  context.save();
  withAlpha(context, alpha, () => {
    context.translate(width / 2, height / 2);
    context.scale(scale, scale);
    context.translate(-width / 2, -height / 2);
    drawPhoto(context, image, photo, width, height, localTime);
  });
  context.restore();
}

function drawTransition(context, frame, width, height, type, getImage) {
  const progress = clamp(frame.progress, 0, 1);
  const previousPhoto = frame.previous.photo;
  const currentPhoto = frame.segment.photo;
  const previousImage = getImage(previousPhoto.id);
  const currentImage = getImage(currentPhoto.id);

  switch (type) {
    case 'fade': {
      if (progress < 0.5) {
        drawPhoto(context, previousImage, previousPhoto, width, height, frame.previousTime);
        context.save();
        context.globalAlpha = progress * 2;
        context.fillStyle = '#000000';
        context.fillRect(0, 0, width, height);
        context.restore();
      } else {
        drawPhoto(context, currentImage, currentPhoto, width, height, frame.localTime);
        context.save();
        context.globalAlpha = (1 - progress) * 2;
        context.fillStyle = '#000000';
        context.fillRect(0, 0, width, height);
        context.restore();
      }
      break;
    }
    case 'slide': {
      context.save();
      context.translate(-progress * width, 0);
      drawPhoto(context, previousImage, previousPhoto, width, height, frame.previousTime);
      context.restore();
      context.save();
      context.translate((1 - progress) * width, 0);
      drawPhoto(context, currentImage, currentPhoto, width, height, frame.localTime);
      context.restore();
      break;
    }
    case 'zoom': {
      drawZoom(context, previousImage, previousPhoto, width, height, frame.previousTime, 1 - progress, 1 + progress * 0.12);
      drawZoom(context, currentImage, currentPhoto, width, height, frame.localTime, progress, 0.9 + progress * 0.1);
      break;
    }
    case 'wipe': {
      drawPhoto(context, previousImage, previousPhoto, width, height, frame.previousTime);
      context.save();
      context.beginPath();
      context.rect(0, 0, width * progress, height);
      context.clip();
      drawPhoto(context, currentImage, currentPhoto, width, height, frame.localTime);
      context.restore();
      context.save();
      context.globalAlpha = 0.45;
      context.fillStyle = '#ffffff';
      context.fillRect(Math.max(0, width * progress - 1), 0, 2, height);
      context.restore();
      break;
    }
    case 'crossfade':
    default: {
      drawPhoto(context, previousImage, previousPhoto, width, height, frame.previousTime);
      withAlpha(context, progress, () => {
        drawPhoto(context, currentImage, currentPhoto, width, height, frame.localTime);
      });
      break;
    }
  }
}

/**
 * Draw one frame.
 * @param {CanvasRenderingContext2D} context
 * @param {number} width
 * @param {number} height
 * @param {{segments: Array, total: number}} timeline
 * @param {number} time seconds
 * @param {(id: string) => CanvasImageSource | null} getImage
 */
export function renderFrame(context, width, height, timeline, time, getImage) {
  context.save();
  context.globalAlpha = 1;
  context.fillStyle = '#000000';
  context.fillRect(0, 0, width, height);

  const frame = locateFrame(timeline, time);
  if (!frame) {
    context.restore();
    return;
  }

  if (frame.previous && frame.segment.transition > 0) {
    drawTransition(context, frame, width, height, frame.segment.transitionType || 'crossfade', getImage);
  } else {
    drawPhoto(
      context,
      getImage(frame.segment.photo.id),
      frame.segment.photo,
      width,
      height,
      frame.localTime
    );
  }

  context.restore();
}
