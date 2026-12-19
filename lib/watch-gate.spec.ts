import assert from "node:assert/strict";
import {
  clampRating,
  guardedSeekTime,
  hasWatchedFull,
  isUsableDuration,
  nextWatchedTime,
  remainingSeconds,
  watchProgress,
} from "./watch-gate";

assert.equal(clampRating(0.2), 1);
assert.equal(clampRating(10.8), 10);
assert.equal(clampRating(7.44), 7.4);

assert.equal(remainingSeconds(20, 6.2), 14);
assert.equal(remainingSeconds(20, 20), 0);
assert.equal(remainingSeconds(Number.NaN, 3), null);

assert.equal(watchProgress(20, 5), 0.25);
assert.equal(watchProgress(0, 5), 0);

assert.equal(hasWatchedFull(20, 10, false), false);
assert.equal(hasWatchedFull(20, 19.8, false), true);
assert.equal(hasWatchedFull(20, 4, true), true);
assert.equal(hasWatchedFull(Number.NaN, 4, false), false);

assert.equal(nextWatchedTime(4, 4.3), 4.3);
assert.equal(nextWatchedTime(4, 12), 4);
assert.equal(nextWatchedTime(4, 3.1), 4);

assert.equal(guardedSeekTime(5, 5.2), 5.2);
assert.equal(guardedSeekTime(5, 18), 5);

assert.equal(isUsableDuration(20), true);
assert.equal(isUsableDuration(0), false);
assert.equal(isUsableDuration(Infinity), false);

console.log("watch-gate spec ok");
