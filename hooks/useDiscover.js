"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../lib/api";

/**
 * Owns the Discover data: the feed, the matches, and swiping.
 *
 * Swipes are optimistic: the card leaves the feed immediately and the request
 * is saved in the background. Requests are queued so they reach the server in
 * the order the user swiped. If a save fails, the profile is put back on top.
 */
export function useDiscover({ onNewMatch }) {
  const [feed, setFeed] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const queue = useRef(Promise.resolve());
  const onNewMatchRef = useRef(onNewMatch);
  onNewMatchRef.current = onNewMatch;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [nextFeed, nextMatches] = await Promise.all([api.feed(), api.matches()]);
      setFeed(nextFeed);
      setMatches(nextMatches);
    } catch {
      setError("Could not load profiles. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const swipe = useCallback((profile, direction) => {
    setError("");
    setFeed((current) => current.filter((p) => p.id !== profile.id));

    queue.current = queue.current.then(async () => {
      try {
        const result = await api.swipe(profile.id, direction);
        if (!result.matched) return;
        setMatches((current) =>
          current.some((p) => p.id === profile.id) ? current : [profile, ...current],
        );
        if (result.createdMatch) onNewMatchRef.current?.(profile);
      } catch (err) {
        if (err.status === 409) {
          // Already swiped elsewhere (e.g. another tab): trust the server.
          setFeed(await api.feed().catch(() => []));
          setError("That profile was already swiped, so your feed was refreshed.");
          return;
        }
        setFeed((current) =>
          current.some((p) => p.id === profile.id) ? current : [profile, ...current],
        );
        setError(`Couldn't save your swipe on ${profile.name}. Please try again.`);
      }
    });
  }, []);

  const refreshMatches = useCallback(async () => {
    try {
      setMatches(await api.matches());
    } catch {
      setError("Could not load your matches. Please try again.");
    }
  }, []);

  const reset = useCallback(async () => {
    try {
      await queue.current;
      await api.reset();
      await load();
    } catch {
      setError("Could not reset the demo.");
    }
  }, [load]);

  return { feed, matches, loading, error, swipe, refreshMatches, reset, reload: load };
}
