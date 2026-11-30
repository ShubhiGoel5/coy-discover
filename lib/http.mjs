import { getStore } from "./store.mjs";

const ALLOWED_SWIPE_FIELDS = new Set(["profileId", "direction"]);

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function isValidSwipeBody(body) {
  return (
    body !== null &&
    typeof body === "object" &&
    !Array.isArray(body) &&
    Object.keys(body).every((key) => ALLOWED_SWIPE_FIELDS.has(key))
  );
}

/**
 * Builds the route handlers. The store is injected so tests can use an
 * in-memory database.
 */
export function makeHandlers(getStoreInstance = getStore, env = process.env) {
  return {
    feed() {
      return json(getStoreInstance().feed());
    },

    matches() {
      return json(getStoreInstance().matches());
    },

    async swipe(request) {
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "Invalid JSON" }, 400);
      }

      // Unknown fields (e.g. a spoofed userId) are rejected outright.
      if (!isValidSwipeBody(body)) {
        return json({ error: "Expected profileId and direction" }, 400);
      }

      const result = getStoreInstance().swipe(body.profileId, body.direction);
      if (result.status !== 200) return json({ error: result.error }, result.status);
      return json({ matched: result.matched, createdMatch: result.createdMatch });
    },

    reset() {
      if (env.DISABLE_DEMO_RESET === "true") {
        return json({ error: "Demo reset is disabled" }, 403);
      }
      getStoreInstance().reset();
      return json({ ok: true });
    },
  };
}

export const handlers = makeHandlers();
