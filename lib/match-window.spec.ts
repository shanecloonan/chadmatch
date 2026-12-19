import assert from "node:assert/strict";
import {
  MATCH_VIDEO_WINDOW_MS,
  matchExpired,
  matchWindowOpen,
  ratingLine,
  remainingCallWindowMs,
  videoCallDeadlineMs,
} from "./match-window";

const created = "2026-12-19T12:00:00.000Z";
const createdMs = new Date(created).getTime();

assert.equal(videoCallDeadlineMs({ created_at: created }), createdMs + MATCH_VIDEO_WINDOW_MS);
assert.equal(
  videoCallDeadlineMs({ created_at: created, video_call_deadline_at: "2026-12-20T18:00:00.000Z" }),
  new Date("2026-12-20T18:00:00.000Z").getTime(),
);

const fresh = { status: "active", created_at: created, video_call_deadline_at: null, video_call_completed_at: null };
assert.equal(matchWindowOpen(fresh, createdMs + 60_000), true);
assert.equal(matchExpired(fresh, createdMs + 60_000), false);
assert.equal(remainingCallWindowMs(fresh, createdMs + 60_000), MATCH_VIDEO_WINDOW_MS - 60_000);

assert.equal(matchWindowOpen(fresh, createdMs + MATCH_VIDEO_WINDOW_MS), false);
assert.equal(matchExpired(fresh, createdMs + MATCH_VIDEO_WINDOW_MS), true);

const completed = { ...fresh, video_call_completed_at: "2026-12-19T13:00:00.000Z" };
assert.equal(matchWindowOpen(completed, createdMs + MATCH_VIDEO_WINDOW_MS + 1), true);
assert.equal(matchExpired(completed, createdMs + MATCH_VIDEO_WINDOW_MS + 1), false);
assert.equal(remainingCallWindowMs(completed, createdMs + 60_000), 0);

assert.equal(matchExpired({ ...fresh, status: "expired" }, createdMs), true);
assert.equal(matchWindowOpen({ ...fresh, status: "unmatched" }, createdMs), false);

assert.deepEqual(ratingLine(8.4, 142), { score: "8.4", count: 142 });
assert.deepEqual(ratingLine(null, 0), { score: null, count: 0 });
assert.deepEqual(ratingLine(7, 0), { score: null, count: 0 });

console.log("match-window spec ok");
