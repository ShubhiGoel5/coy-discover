"use client";

import { useEffect, useRef, useState } from "react";
import { ProfileCard, dragTransform } from "./ProfileCard";
import { SWIPE_DISTANCE, useSwipeGesture } from "../hooks/useSwipeGesture";

const FLY_AWAY_MS = 320;

/** A swiped card flying off screen. It is purely visual and not interactive. */
function LeavingCard({ profile, direction, from, onDone }) {
  const ref = useRef(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const sign = direction === "like" ? 1 : -1;
    const distance = Math.max(window.innerWidth, 600);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const animation = ref.current.animate(
      [
        { transform: dragTransform(from), opacity: 1 },
        {
          transform: `translate(${sign * distance}px, ${from.y * 0.35 + 60}px) rotate(${sign * 30}deg)`,
          opacity: 0,
        },
      ],
      {
        duration: reduceMotion ? 0 : FLY_AWAY_MS,
        easing: "cubic-bezier(0.4, 0, 0.8, 0.6)",
        fill: "forwards",
      },
    );
    animation.onfinish = () => onDoneRef.current();
    return () => animation.cancel();
  }, [direction, from]);

  return (
    <ProfileCard
      cardRef={ref}
      profile={profile}
      dragX={direction === "like" ? SWIPE_DISTANCE : -SWIPE_DISTANCE}
      className="leaving"
      aria-hidden="true"
    />
  );
}

/**
 * The card stack: the current profile on top, the next one peeking out
 * behind it, plus any cards still flying away.
 */
export function SwipeDeck({ feed, onSwipe, disabled, likeButtonRef }) {
  const [leaving, setLeaving] = useState([]);
  const top = feed[0];

  function commit(direction, from = { x: 0, y: 0 }) {
    if (!top || disabled) return;
    setLeaving((cards) => [...cards, { profile: top, direction, from }]);
    onSwipe(top, direction);
  }

  const { offset, dragging, handlers } = useSwipeGesture({ onSwipe: commit, disabled });

  // Keyboard: ← to pass, → to like.
  const commitRef = useRef(commit);
  commitRef.current = commit;
  useEffect(() => {
    function onKeyDown(event) {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target.closest?.("input, textarea, select, [contenteditable]")) return;
      const direction = { ArrowRight: "like", ArrowLeft: "pass" }[event.key];
      if (!direction) return;
      event.preventDefault();
      commitRef.current(direction);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // The card behind grows into place as the top card is dragged away.
  const progress = Math.min(Math.abs(offset.x) / SWIPE_DISTANCE, 1);
  const backTransform = `translateY(${(1 - progress) * 14}px) scale(${0.94 + 0.06 * progress})`;

  return (
    <>
      <p className="count">
        {feed.length} {feed.length === 1 ? "profile" : "profiles"} to discover
      </p>

      <div className="deck">
        {feed
          .slice(0, 2)
          .map((profile, index) =>
            index === 0 ? (
              <ProfileCard
                key={profile.id}
                profile={profile}
                dragX={offset.x}
                className={`top ${dragging ? "dragging" : ""}`}
                style={{ transform: dragTransform(offset) }}
                {...handlers}
              />
            ) : (
              <ProfileCard
                key={profile.id}
                profile={profile}
                className="back"
                style={{ transform: backTransform }}
                aria-hidden="true"
                inert
              />
            ),
          )}
        {leaving.map((card) => (
          <LeavingCard
            key={`leaving-${card.profile.id}`}
            {...card}
            onDone={() => setLeaving((cards) => cards.filter((c) => c !== card))}
          />
        ))}
      </div>

      <div className="actions">
        <button
          aria-label="Pass profile"
          className="passButton"
          disabled={disabled}
          onClick={() => commit("pass")}
        >
          ×
        </button>
        <button
          ref={likeButtonRef}
          aria-label="Like profile"
          className="likeButton"
          disabled={disabled}
          onClick={() => commit("like")}
        >
          ♥
        </button>
      </div>
      <p className="hint">
        Swipe left to pass · right to like
        <span className="keyHint"> · or use ← → keys</span>
      </p>
    </>
  );
}
