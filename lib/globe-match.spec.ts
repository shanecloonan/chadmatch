import assert from "node:assert/strict";
import { partnerToInvite, placesOverlap, rankPartners, shouldAcceptInvite, type GlobeSeeker } from "./globe-match";

function seeker(patch: Partial<GlobeSeeker> & Pick<GlobeSeeker, "id">): GlobeSeeker {
  return {
    mode: "anonymous",
    gender: "female",
    age: 28,
    prefGender: "any",
    ageMin: 18,
    ageMax: 45,
    locMode: "worldwide",
    region: null,
    countries: [],
    interests: [],
    waitingSince: 1,
    skipped: [],
    phase: "waiting",
    signedIn: false,
    hasProfile: false,
    ...patch,
  };
}

const world = seeker({ id: "a" });
const europe = seeker({ id: "b", locMode: "region", region: "europe" });
const us = seeker({ id: "c", locMode: "countries", countries: ["US"] });
const north = seeker({ id: "d", locMode: "region", region: "north-america" });
const emptyRegion = seeker({ id: "e", locMode: "region", region: null });

assert.equal(placesOverlap(world, europe), true);
assert.equal(placesOverlap(europe, us), false);
assert.equal(placesOverlap(north, us), true);
assert.equal(placesOverlap(world, emptyRegion), false);
assert.equal(placesOverlap(us, seeker({ id: "f", locMode: "countries", countries: ["US", "CA"] })), true);
assert.equal(placesOverlap(us, seeker({ id: "g", locMode: "countries", countries: ["FR"] })), false);

const older = seeker({ id: "a", age: 50, ageMin: 18, ageMax: 60, waitingSince: 10, interests: ["music"] });
const younger = seeker({ id: "b", age: 22, ageMin: 21, ageMax: 30, waitingSince: 20, interests: ["music", "art"] });
assert.equal(rankPartners(older, [older, younger]).length, 0, "age filters are mutual");

const low = seeker({ id: "a", waitingSince: 5, interests: ["music", "gym"] });
const shared = seeker({ id: "m", waitingSince: 50, interests: ["gym"] });
const waited = seeker({ id: "z", waitingSince: 1, interests: [] });
const ranked = rankPartners(low, [low, shared, waited]);
assert.deepEqual(ranked.map((item) => item.id), ["m", "z"]);

const left = seeker({ id: "a", interests: ["music"] });
const right = seeker({ id: "b", interests: ["music"] });
assert.equal(partnerToInvite(left, [left, right], false)?.id, "b");
assert.equal(partnerToInvite(right, [left, right], false), null);
assert.equal(shouldAcceptInvite(right, left, [left, right], false), true);

const skipped = seeker({ id: "a", skipped: ["b"] });
assert.equal(partnerToInvite(skipped, [skipped, right], true), null);

const men = seeker({ id: "a", gender: "male", prefGender: "female" });
const men2 = seeker({ id: "b", gender: "male", prefGender: "female" });
assert.equal(partnerToInvite(men, [men, men2], true), null);

const cycleA = seeker({ id: "a", interests: ["ab", "ab2"] });
const cycleB = seeker({ id: "b", interests: ["ab", "ab2", "bc", "bc2", "bc3"] });
const cycleC = seeker({ id: "c", interests: ["bc", "bc2", "bc3"] });
const cycle = [cycleA, cycleB, cycleC];
assert.equal(partnerToInvite(cycleA, cycle, false), null);
assert.equal(partnerToInvite(cycleB, cycle, false)?.id, "c");
assert.equal(partnerToInvite(cycleC, cycle, false), null);
assert.equal(shouldAcceptInvite(cycleC, cycleB, cycle, false), true);
assert.equal(partnerToInvite(cycleA, cycle, true)?.id, "b");

console.log("globe-match spec ok");
