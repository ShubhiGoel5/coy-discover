"use client";

import { useRef, useState } from "react";
import { useDiscover } from "../hooks/useDiscover";
import { BottomNav } from "./BottomNav";
import { MatchDialog } from "./MatchDialog";
import { MatchesList } from "./MatchesList";
import { SwipeDeck } from "./SwipeDeck";

function AllCaughtUp({ onShowMatches, onReset }) {
  return (
    <div className="empty">
      <div className="bigIcon">✧</div>
      <h2>You&apos;re all caught up</h2>
      <p>You&apos;ve discovered everyone for now.</p>
      <button onClick={onShowMatches}>See your matches</button>
      <button className="textButton" onClick={onReset}>
        Start over (reset demo)
      </button>
    </div>
  );
}

export default function DiscoverApp() {
  const [tab, setTab] = useState("Discover");
  const [view, setView] = useState("feed"); // "feed" | "matches"
  const [newMatch, setNewMatch] = useState(null);
  const likeButtonRef = useRef(null);

  const { feed, matches, loading, error, swipe, refreshMatches, reset, reload } = useDiscover({
    onNewMatch: setNewMatch,
  });

  function showMatches() {
    setView("matches");
    refreshMatches();
  }

  function closeMatch() {
    setNewMatch(null);
    likeButtonRef.current?.focus();
  }

  async function resetDemo() {
    if (!window.confirm("Reset the demo? All your likes, passes and matches will be cleared.")) {
      return;
    }
    await reset();
    setView("feed");
  }

  return (
    <div className="shell">
      <header>
        <div className="wordmark">
          coy<span>.</span>
        </div>
        <span className="privacy">♡ mutual only</span>
      </header>

      <main>
        {/* The Home tab is intentionally blank for this assignment. */}
        {tab === "Discover" && (
          <>
            <div className="heading">
              <div>
                <p className="eyebrow">MAKE A CONNECTION</p>
                <h1>Discover</h1>
              </div>
              <button className="matchesLink" onClick={showMatches}>
                ♡ Matches <span>{matches.length}</span>
              </button>
            </div>

            <div className="switch">
              <button aria-pressed={view === "feed"} onClick={() => setView("feed")}>
                For you
              </button>
              <button aria-pressed={view === "matches"} onClick={showMatches}>
                Matches
              </button>
            </div>

            {error && (
              <div role="alert" className="error">
                {error} <button onClick={reload}>Refresh</button>
              </div>
            )}

            {loading ? (
              <div className="empty" role="status">
                Finding people…
              </div>
            ) : view === "matches" ? (
              <MatchesList
                matches={matches}
                onDiscover={() => setView("feed")}
                onReset={resetDemo}
              />
            ) : feed.length > 0 ? (
              <SwipeDeck
                feed={feed}
                onSwipe={swipe}
                disabled={Boolean(newMatch)}
                likeButtonRef={likeButtonRef}
              />
            ) : (
              <AllCaughtUp onShowMatches={showMatches} onReset={resetDemo} />
            )}
          </>
        )}
      </main>

      <BottomNav current={tab} onChange={setTab} />

      {newMatch && (
        <MatchDialog
          profile={newMatch}
          onClose={closeMatch}
          onViewMatches={() => {
            setNewMatch(null);
            showMatches();
          }}
        />
      )}
    </div>
  );
}
