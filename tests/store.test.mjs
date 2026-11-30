import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createStore, databasePath } from "../lib/store.mjs";
import { makeHandlers } from "../lib/http.mjs";

/** A fresh in-memory store, closed automatically when the test ends. */
function freshStore(t) {
  const store = createStore(":memory:");
  t.after(() => store.close());
  return store;
}

const PUBLIC_FIELDS = ["age", "bio", "city", "id", "interests", "name", "photo"];

test("feed has 30 complete public profiles and no incoming-like flags", (t) => {
  const feed = freshStore(t).feed();
  assert.equal(feed.length, 30);
  for (const profile of feed) {
    assert.deepEqual(Object.keys(profile).sort(), PUBLIC_FIELDS);
    assert.ok(profile.age >= 18);
  }
});

test("incoming likes alone never appear as matches", (t) => {
  assert.deepEqual(freshStore(t).matches(), []);
});

test("mutual like creates a match and removes the profile from the feed", (t) => {
  const store = freshStore(t);
  assert.deepEqual(store.swipe(1, "like"), { status: 200, matched: true, createdMatch: true });
  assert.equal(store.matches()[0].id, 1);
  assert.equal(store.feed().length, 29);
  assert.ok(!store.feed().some((p) => p.id === 1));
});

test("one-way like does not match", (t) => {
  const store = freshStore(t);
  assert.equal(store.swipe(2, "like").matched, false);
  assert.deepEqual(store.matches(), []);
});

test("a pass looks identical whether or not the profile liked you", (t) => {
  const store = freshStore(t);
  // Profile 1 liked the user, profile 2 did not.
  assert.deepEqual(store.swipe(1, "pass"), store.swipe(2, "pass"));
  assert.equal(store.matches().length, 0);
  assert.equal(store.feed().length, 28);
});

test("identical retries are idempotent; a conflicting retry is rejected", (t) => {
  const store = freshStore(t);
  store.swipe(1, "like");
  assert.deepEqual(store.swipe(1, "like"), { status: 200, matched: true, createdMatch: false });
  assert.equal(store.swipe(1, "pass").status, 409);
  assert.equal(store.matches().length, 1);
});

test("invalid and nonexistent profiles do not change state", (t) => {
  const store = freshStore(t);
  for (const id of [0, -1, 1.2, "1", null]) {
    assert.equal(store.swipe(id, "like").status, 400);
  }
  assert.equal(store.swipe(1, "skip").status, 400);
  assert.equal(store.swipe(999, "like").status, 404);
  assert.equal(store.feed().length, 30);
});

test("feed is empty after all 30 swipes", (t) => {
  const store = freshStore(t);
  for (const profile of store.feed()) store.swipe(profile.id, "pass");
  assert.deepEqual(store.feed(), []);
  assert.deepEqual(store.matches(), []);
});

test("feed and matches survive reopening the database", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "coy-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, "db.sqlite");

  let store = createStore(path);
  store.swipe(1, "like");
  store.swipe(2, "pass");
  store.close();

  store = createStore(path);
  assert.equal(store.feed().length, 28);
  assert.equal(store.matches()[0].id, 1);
  store.close();
});

test("reset clears the user's swipes but keeps incoming likes", (t) => {
  const store = freshStore(t);
  store.swipe(1, "like");
  store.swipe(2, "pass");
  store.reset();
  assert.equal(store.feed().length, 30);
  assert.deepEqual(store.matches(), []);
  // Profile 1 still likes the user, so liking again matches again.
  assert.equal(store.swipe(1, "like").createdMatch, true);
});

test("API contract, no-store caching, malformed input and spoofing protection", async (t) => {
  const store = freshStore(t);
  const handlers = makeHandlers(() => store, {});
  const post = (body) =>
    handlers.swipe(new Request("http://localhost/swipe", { method: "POST", body }));

  assert.equal(handlers.feed().headers.get("cache-control"), "no-store");
  assert.equal((await handlers.feed().json()).length, 30);

  assert.equal((await post("{")).status, 400);
  const spoofed = JSON.stringify({ profileId: 1, direction: "like", userId: 2 });
  assert.equal((await post(spoofed)).status, 400);

  const liked = await post(JSON.stringify({ profileId: 1, direction: "like" }));
  assert.deepEqual(await liked.json(), { matched: true, createdMatch: true });
  assert.equal((await handlers.matches().json()).length, 1);
});

test("reset endpoint works by default and can be disabled", async (t) => {
  const store = freshStore(t);
  store.swipe(1, "like");

  const disabled = makeHandlers(() => store, { DISABLE_DEMO_RESET: "true" });
  assert.equal(disabled.reset().status, 403);
  assert.equal(store.matches().length, 1);

  const enabled = makeHandlers(() => store, {});
  assert.equal(enabled.reset().status, 200);
  assert.equal(store.matches().length, 0);
});

test("database path: env override, Vercel /tmp, local default", () => {
  assert.equal(databasePath({ DATABASE_PATH: "/x/db.sqlite", VERCEL: "1" }), "/x/db.sqlite");
  assert.equal(databasePath({ VERCEL: "1" }), "/tmp/discover.sqlite");
  assert.equal(databasePath({}), "data/discover.sqlite");
});
