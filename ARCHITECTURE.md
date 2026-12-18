# Chad Match architecture

Chad Match is a mobile-first Next.js app. The live face scan is always the first photo people see. After a passed scan, a member can add up to 3 extra photos. Men match with women, and women match with men. Passing the live scan is enough to enter. There is no percentile gate.

## Live scan

MediaPipe Face Landmarker reads 478 landmarks from the front camera, with blendshapes for a blink and a relaxed expression. The guided check is: look straight and blink, turn slightly left, turn slightly right, hold neutral. The portrait is a JPEG of that frame in the private `cm-scans` bucket. `cm_submit_face_scan` stores the score and sets admission.

Optional extras live in the same private `cm-scans` bucket at `<user_id>/extra-<timestamp>.<ext>` and are stored on `cm_profiles.extra_photo_paths` (maximum 3). Discover and related profiles return that array. The live scan stays slide 1.

The open weights are canthal tilt, gonial angle, IPD ratio, fWHR, midface ratio, bilateral symmetry, jawline definition, and skin clarity. Skin clarity is the lighting-normalized luminance variation of the cheeks and forehead. It does not score skin color. Each measure becomes a z-score against a published ideal, and the weighted z-score becomes a /10 and a normal-curve percentile. Scans expire after 30 days.

## People's Rating and Looksmatch

People's Rating is a separate crowd /10 (`cm_cast_score_vote`). Auto-Match uses `cm_private.effective_score`: the face scan, ramping smoothly to 60% People's Rating and 40% face scan once a member has 10 votes. The default band is ±1.0 point (`p_max_delta`), with ±2.0 available in the app. The server accepts roughly 0.5 to 2.0.

## Pools, distance, and the globe

Public and Private pools are symmetrical. Private scores, including People's Rating, are nulled in SQL for other members. Your own profile still shows them.

Browser geolocation is offset by a random 0.6–1.4 miles before `lat`/`lng` is saved. Discover distances come back as whole miles with a 2-mile floor. `cm_get_globe_pins` rounds city clusters to 0.1° (about 7 miles). Raw coordinates of other members are never returned.

## Meeting and talking

Classic Swipe writes `cm_swipes`. A mutual like creates a match. Tier Drops lock in through `cm_tier_drops` on a Thursday 8:00 p.m. to Friday 8:00 a.m. window. Random Match calls `cm_random_match`. Chat is realtime on `cm_messages` and `cm_message_reactions`, with hearts, replies, and photos in `cm-chat-media`. The Lounge is the same pattern on `cm_lounge_messages` and `cm_lounge_reactions`.

## Reality audit

Height (stored as centimeters) and weight (pounds, 70–600) are required. Seven days after a match, `cm_submit_reality_audit` accepts one height check and one weight check. The server enforces the wait, one audit per match, and a cap of about 60% of eligible matches. Totals ride along on discover and related profiles.

## After Dark

After Dark is a separate, non-explicit casual pool. It is opt-in (`after_dark_enabled`) and does not use the face-scan score. Members set an optional alias, headline, and vibe photo at `<user_id>/after-dark/<file>` in the private `cm-scans` bucket. `after_dark_linked` adds an After Dark pill on the normal discover card.

The deck and ratings come from `cm_get_after_dark_profiles` (`swipe` or `rate`). Swipes go through `cm_after_dark_swipe`. Ratings go through `cm_cast_after_dark_vote` and land on `after_dark_score` / `after_dark_vote_count`. Chat is realtime on `cm_after_dark_messages`. `cm_toggle_after_dark_reveal` opens the main face card only after both people reveal. `cm_get_after_dark_matches` fills the revealed main-profile columns only when `both_revealed` is true.
