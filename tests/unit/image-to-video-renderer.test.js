import { describe, expect, it } from 'vitest';
import {
  buildTimeline,
  clamp,
  locateFrame,
  neededPhotoIds
} from '../../js/image-to-video/renderer.js';

const photos = (durations) =>
  durations.map((duration, index) => ({
    id: `photo-${index}`,
    duration,
    motion: 'kenburns',
    fit: 'cover'
  }));

describe('image to video timeline', () => {
  it('overlaps neighbouring clips by the transition duration', () => {
    const timeline = buildTimeline(photos([3, 3, 3]), 0.6, 'crossfade');
    const starts = timeline.segments.map((segment) => segment.start);
    expect(starts[0]).toBe(0);
    expect(starts[1]).toBeCloseTo(2.4, 5);
    expect(starts[2]).toBeCloseTo(4.8, 5);
    expect(timeline.total).toBeCloseTo(7.8, 5);
    expect(timeline.segments[1].transition).toBeCloseTo(0.6, 5);
    expect(timeline.segments[1].transitionType).toBe('crossfade');
  });

  it('shortens the overlap so a very short photo is still visible', () => {
    const timeline = buildTimeline(photos([1, 1]), 0.6);
    expect(timeline.segments[1].start).toBeCloseTo(0.5, 5);
    expect(timeline.segments[1].transition).toBeCloseTo(0.5, 5);
    expect(timeline.total).toBeCloseTo(1.5, 5);
  });

  it('uses no overlap when the transition is zero', () => {
    const timeline = buildTimeline(photos([2, 2]), 0);
    expect(timeline.segments[1].start).toBe(2);
    expect(timeline.total).toBe(4);
  });
});

describe('image to video frame lookup', () => {
  const timeline = buildTimeline(photos([3, 3, 3]), 0.6, 'slide');

  it('returns the outgoing photo before a transition starts', () => {
    const frame = locateFrame(timeline, 2.2);
    expect(frame.index).toBe(0);
    expect(frame.previous).toBe(null);
    expect(frame.localTime).toBeCloseTo(2.2, 5);
  });

  it('enters the incoming photo and reports transition progress', () => {
    const frame = locateFrame(timeline, 2.5);
    expect(frame.index).toBe(1);
    expect(frame.previous).toBe(timeline.segments[0]);
    expect(frame.localTime).toBeCloseTo(0.1, 5);
    expect(frame.progress).toBeCloseTo(1 / 6, 5);
  });

  it('finishes the transition and shows only the current photo', () => {
    const frame = locateFrame(timeline, 3.1);
    expect(frame.index).toBe(1);
    expect(frame.previous).toBe(null);
    expect(frame.progress).toBe(1);
  });

  it('clamps the final frame to the end of the timeline', () => {
    const frame = locateFrame(timeline, 99);
    expect(frame.index).toBe(2);
    expect(frame.localTime).toBeLessThanOrEqual(3);
  });

  it('asks for both photos while a transition is visible', () => {
    expect(neededPhotoIds(timeline, 2.5)).toEqual(['photo-1', 'photo-0']);
    expect(neededPhotoIds(timeline, 1)).toEqual(['photo-0']);
  });

  it('clamps numbers into a range', () => {
    expect(clamp(-2, 0, 1)).toBe(0);
    expect(clamp(4, 0, 1)).toBe(1);
    expect(clamp('0.5', 0, 1)).toBe(0.5);
  });
});
