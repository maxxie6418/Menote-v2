import assert from "node:assert/strict";
import { test } from "node:test";
import { pullPages } from "../src/pullPages.ts";

test("waits for each snapshot page to commit before requesting the next", async () => {
  const calls = [];
  await pullPages({
    cursor: "0", maxPages: 3,
    async readPage(cursor) {
      calls.push(["read", cursor]);
      return { fullResync: true, hasMore: cursor === "0", nextCursor: cursor === "0" ? "full:200" : "42" };
    },
    async applyPage(_page, { first, last, snapshot, next }) {
      calls.push(["apply", first, last, snapshot, next]);
    },
  });
  assert.deepEqual(calls, [
    ["read", "0"], ["apply", true, false, true, "full:200"],
    ["read", "full:200"], ["apply", false, true, true, "42"],
  ]);
});

test("rejects a stalled cursor and an incomplete bounded snapshot", async () => {
  const options = { cursor: "0", maxPages: 1, async applyPage() {} };
  await assert.rejects(pullPages({
    ...options, async readPage() { return { hasMore: true, nextCursor: "0" }; },
  }), /pull_cursor_stalled/);
  await assert.rejects(pullPages({
    ...options, async readPage() { return { fullResync: true, hasMore: true, nextCursor: "full:200" }; },
  }), /full_resync_incomplete/);
});
