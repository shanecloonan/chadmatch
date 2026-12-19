# Rating Match architecture

Rating Match is a mobile-first Next.js app. The live video check is always the first card people see. After it, a member can add up to 3 extra photos. Men match with women, and women match with men. Finishing the live video check is enough to enter. There is no percentile gate.

## Live video check

`/scan` records a guided 20-second clip in the browser: look straight, turn slightly left, turn slightly right, then a natural smile and a slight nod. A hard stop cuts the recording at 30 seconds. `MediaRecorder` prefers `video/mp4`, then WebM. If `MediaRecorder` is missing, a camera file input is the fallback.

The poster is a JPEG grabbed from the camera during the first step. Both files go to the private `cm-scans` bucket: `<user_id>/live-video-<timestamp>.<ext>` and `<user_id>/poster-<timestamp>.jpg`. `cm_submit_live_video` stores the paths, sets the poster as the avatar, and admits the member for 30 days.

Optional extras live in the same bucket at `<user_id>/extra-<timestamp>.<ext>` and are stored on `cm_profiles.extra_photo_paths` (maximum 3). Discover returns `scan_video_path` so Card #1 can play the live clip. The live video stays slide 1. On Classic Swipe, Card #1 plays once through its full duration before the 1.0–10.0 rating unlocks. Pass, like, swipe gestures, and keyboard next stay locked until that rating is entered. The rating is saved with `cm_cast_score_vote`, then the swipe is written to `cm_swipes`.

## People's Rating and Looksmatch

People's Rating is the only score, a crowd /10. A new member sets `initial_self_score` (1.0–10.0) with `cm_set_initial_score`. That value counts as one normal vote. Community votes go through `cm_cast_score_vote`, which recomputes `peoples_score` and `peoples_vote_count` with the starting rating included at equal weight. The starting rating locks once other members have voted.

Auto-Match uses `cm_private.effective_score`, which is 100% `peoples_score`. The default band is ±1.0 point (`p_max_delta`), with ±2.0 available in the app. The server accepts roughly 0.5 to 2.0.

## Pools and distance

Public and Private pools are symmetrical. Private scores, including People's Rating, are nulled in SQL for other members. Your own profile still shows them.

Browser geolocation is offset by a random 0.6–1.4 miles before `lat`/`lng` is saved. Discover distances come back as whole miles with a 2-mile floor. Raw coordinates of other members are never returned.

## Meeting and talking

Classic Swipe writes `cm_swipes` after the member watches the live face video and casts a People's Rating. A mutual like creates a match. Random Match calls `cm_random_match`. Globe at `/globe` is a separate 1-on-1 world chat. Chat is realtime on `cm_messages` and `cm_message_reactions`, with hearts, replies, and photos in `cm-chat-media`. The Lounge is the same pattern on `cm_lounge_messages` and `cm_lounge_reactions`.

## Three ratings

Every profile shows three scores, each with the rating count:

- Members rating: signed-in members rating live video cards. Classic Swipe requires a rating before pass or like. Stored on `peoples_score` / `peoples_vote_count`.
- Public rating: the open `/rate` feed. Opt-in only. Each device can vote once per opted-in account through `cm_cast_public_rating`, with a unique `(target_id, device_hash)` constraint.
- Post-call rating: attractiveness out of 10 from the mandatory rating after a match video call. Stored on `post_call_score` / `post_call_vote_count`.

Private-pool Members and Post-call scores stay hidden from other members. Public scores appear only for opted-in profiles.

## 24-hour video call

After two people match, `cm_matches.video_call_deadline_at` is 24 hours out. They complete a video call in that window or `cm_expire_stale_matches` marks the match `expired`. Hanging up a connected call writes `video_call_completed_at` and opens a mandatory post-call rating. `cm_get_pending_call_rating` blocks browsing, matching, and the rest of the app until `cm_submit_match_call_rating` saves attractiveness and whether the live call matched the profile.

## Public Rating Feed

`/rate` is open without an account. Members opt in with `cm_set_public_feed_opt_in`. The feed lists opted-in Face Cards through `cm_public_feed_profiles`. `/api/public-feed` and `/api/public-feed/vote` issue an HttpOnly `rm_pub_dev` cookie, hash it, and pass that device hash so each device can vote once per person. Public votes land on `public_score` / `public_vote_count` and never change `peoples_score`. Signed media URLs are created server-side for opted-in live videos and posters only.

## After Dark

After Dark is a separate, non-explicit casual pool. It is opt-in (`after_dark_enabled`) and uses the After Dark score in that pool. After a mutual Face Card reveal, the main profile shows the Members, Public, and Post-call ratings. Members set an optional alias, headline, and vibe photo at `<user_id>/after-dark/<file>` in the private `cm-scans` bucket. `after_dark_linked` adds an After Dark pill on the normal discover card.

The deck and ratings come from `cm_get_after_dark_profiles` (`swipe` or `rate`). Swipes go through `cm_after_dark_swipe`. Ratings go through `cm_cast_after_dark_vote` and land on `after_dark_score` / `after_dark_vote_count`. Chat is realtime on `cm_after_dark_messages`. `cm_toggle_after_dark_reveal` opens the main card only after both people reveal. `cm_get_after_dark_matches` fills the revealed main-profile columns only when `both_revealed` is true.
