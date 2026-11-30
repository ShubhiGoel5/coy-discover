"use client";

import { useEffect, useRef } from "react";

/** "It's a match!" modal. Rendered only while there is a new match to show. */
export function MatchDialog({ profile, onClose, onViewMatches }) {
  const dialog = useRef(null);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="match-title"
      onCancel={(event) => {
        event.preventDefault(); // Escape key: close through React state instead
        onClose();
      }}
    >
      <div className="matchModal">
        <div className="matchHearts" aria-hidden="true">
          <span>♡</span>
          <span>♡</span>
        </div>
        <h2 id="match-title">It&apos;s a match!</h2>
        <img src={profile.photo} alt="" />
        <p>You and {profile.name} liked each other.</p>
        <p className="hint">A little courage goes a long way.</p>
        <button onClick={onClose}>Keep discovering</button>
        <button className="secondary" onClick={onViewMatches}>
          View matches
        </button>
      </div>
    </dialog>
  );
}
