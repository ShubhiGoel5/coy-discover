import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { profiles, incomingLikes } from "./profiles.mjs";

/** The demo has a single signed-in user. Their id is fixed on the server. */
const CURRENT_USER = 0;

const SCHEMA = `
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS profiles (
    id      INTEGER PRIMARY KEY,
    payload TEXT NOT NULL
  );

  -- One row per (actor, target) pair: a user can swipe a profile only once.
  CREATE TABLE IF NOT EXISTS swipes (
    actor      INTEGER NOT NULL,
    target     INTEGER NOT NULL,
    decision   TEXT NOT NULL CHECK (decision IN ('like', 'pass')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (actor, target),
    CHECK (actor <> target)
  );

  CREATE INDEX IF NOT EXISTS swipes_target ON swipes (target, actor, decision);
`;

/** Runs `work` inside a write transaction, rolling back if it throws. */
function transaction(db, work) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function seed(db) {
  transaction(db, () => {
    const insertProfile = db.prepare("INSERT OR IGNORE INTO profiles (id, payload) VALUES (?, ?)");
    for (const profile of profiles) {
      insertProfile.run(profile.id, JSON.stringify(profile));
    }

    // Pre-seeded likes *towards* the current user. These stay on the server.
    const insertIncomingLike = db.prepare(
      "INSERT OR IGNORE INTO swipes (actor, target, decision) VALUES (?, ?, 'like')",
    );
    for (const profileId of incomingLikes) {
      insertIncomingLike.run(profileId, CURRENT_USER);
    }
  });
}

const decodeProfiles = (rows) => rows.map((row) => JSON.parse(row.payload));

export function createStore(path = "data/discover.sqlite") {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });

  const db = new DatabaseSync(path);
  db.exec(SCHEMA);
  try {
    seed(db);
  } catch (error) {
    db.close();
    throw error;
  }

  const queries = {
    // Every profile the current user has not swiped yet.
    feed: db.prepare(`
      SELECT p.payload
      FROM profiles p
      WHERE NOT EXISTS (
        SELECT 1 FROM swipes s WHERE s.actor = ? AND s.target = p.id
      )
      ORDER BY p.id
    `),

    // A match is two reciprocal likes; it is derived, never stored separately.
    matches: db.prepare(`
      SELECT p.payload
      FROM profiles p
      JOIN swipes mine   ON mine.target = p.id AND mine.actor = ?
      JOIN swipes theirs ON theirs.actor = p.id AND theirs.target = mine.actor
      WHERE mine.decision = 'like' AND theirs.decision = 'like'
      ORDER BY mine.created_at DESC, p.id
    `),

    isMutual: db.prepare(`
      SELECT 1
      FROM swipes mine
      JOIN swipes theirs ON theirs.actor = mine.target AND theirs.target = mine.actor
      WHERE mine.actor = ? AND mine.target = ?
        AND mine.decision = 'like' AND theirs.decision = 'like'
    `),

    profileExists: db.prepare("SELECT 1 FROM profiles WHERE id = ?"),
    existingSwipe: db.prepare("SELECT decision FROM swipes WHERE actor = ? AND target = ?"),
    insertSwipe: db.prepare("INSERT INTO swipes (actor, target, decision) VALUES (?, ?, ?)"),
    resetOwnSwipes: db.prepare("DELETE FROM swipes WHERE actor = ?"),
  };

  return {
    feed() {
      return decodeProfiles(queries.feed.all(CURRENT_USER));
    },

    matches() {
      return decodeProfiles(queries.matches.all(CURRENT_USER));
    },

    /**
     * Records a like or pass. Retrying the same swipe is safe (idempotent);
     * changing a decision after the fact is rejected with 409.
     */
    swipe(profileId, decision) {
      const validId = Number.isSafeInteger(profileId) && profileId > 0;
      if (!validId || !["like", "pass"].includes(decision)) {
        return { status: 400, error: "Invalid profileId or direction" };
      }

      return transaction(db, () => {
        if (!queries.profileExists.get(profileId)) {
          return { status: 404, error: "Profile not found" };
        }

        const existing = queries.existingSwipe.get(CURRENT_USER, profileId);
        if (existing && existing.decision !== decision) {
          return { status: 409, error: "Profile already swiped" };
        }
        if (!existing) {
          queries.insertSwipe.run(CURRENT_USER, profileId, decision);
        }

        // A pass always reports matched: false, so it never leaks an incoming like.
        const matched =
          decision === "like" && Boolean(queries.isMutual.get(CURRENT_USER, profileId));
        return { status: 200, matched, createdMatch: matched && !existing };
      });
    },

    /** Demo helper: forget the current user's swipes. Incoming likes are kept. */
    reset() {
      queries.resetOwnSwipes.run(CURRENT_USER);
    },

    close() {
      db.close();
    },
  };
}

let store;

/**
 * Where the database lives. On Vercel the project folder is read-only, so the
 * database goes in /tmp (writable, but it can be wiped when the server restarts).
 */
export function databasePath(env = process.env) {
  if (env.DATABASE_PATH) return env.DATABASE_PATH;
  if (env.VERCEL) return "/tmp/discover.sqlite";
  return "data/discover.sqlite";
}

export function getStore() {
  store ??= createStore(databasePath());
  return store;
}
