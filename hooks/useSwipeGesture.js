"use client";

import { useRef, useState } from "react";

/** Drag further than this (px) and release to swipe. */
export const SWIPE_DISTANCE = 100;
/** Or flick faster than this (px/ms), as long as the card moved at least MIN_FLICK_DISTANCE. */
const FLICK_VELOCITY = 0.5;
const MIN_FLICK_DISTANCE = 30;
/** Only the last bit of movement counts towards the flick speed. */
const VELOCITY_WINDOW_MS = 100;

/**
 * Pointer-based drag for the top card. Works for mouse, touch and pen.
 *
 * Returns the current drag offset plus handlers to spread on the card. When
 * a drag ends far or fast enough, `onSwipe(direction, offset)` is called;
 * otherwise the card springs back.
 */
export function useSwipeGesture({ onSwipe, disabled = false }) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const drag = useRef(null);

  function reset() {
    drag.current = null;
    setDragging(false);
    setOffset({ x: 0, y: 0 });
  }

  function onPointerDown(event) {
    if (disabled || !event.isPrimary) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;

    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      samples: [{ x: event.clientX, time: event.timeStamp }],
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }

  function onPointerMove(event) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;

    current.samples.push({ x: event.clientX, time: event.timeStamp });
    current.samples = current.samples.filter(
      (sample) => event.timeStamp - sample.time <= VELOCITY_WINDOW_MS,
    );
    setOffset({ x: event.clientX - current.startX, y: event.clientY - current.startY });
  }

  function onPointerUp(event) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;

    const finalOffset = {
      x: event.clientX - current.startX,
      y: event.clientY - current.startY,
    };
    const first = current.samples[0];
    const elapsed = Math.max(event.timeStamp - first.time, 1);
    const velocity = (event.clientX - first.x) / elapsed;

    const farEnough = Math.abs(finalOffset.x) > SWIPE_DISTANCE;
    const flicked =
      Math.abs(velocity) > FLICK_VELOCITY &&
      Math.abs(finalOffset.x) > MIN_FLICK_DISTANCE &&
      Math.sign(velocity) === Math.sign(finalOffset.x);

    // Either way the dragged card returns to rest: a committed swipe hands its
    // final position to the fly-away animation, otherwise CSS springs it back.
    reset();
    if (farEnough || flicked) {
      onSwipe(finalOffset.x > 0 ? "like" : "pass", finalOffset);
    }
  }

  function onPointerCancel() {
    if (drag.current) reset();
  }

  return {
    offset,
    dragging,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onLostPointerCapture: onPointerCancel,
    },
  };
}
