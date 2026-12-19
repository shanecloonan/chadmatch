/**
 * Central copy dictionary for Rating Match.
 * Resolution order: saved override, then the default, then global find-and-replace rules.
 */

export const COPY_SECTIONS = [
  "Homepage",
  "Navigation & Buttons",
  "Popups & Modals",
  "Auth & Email Confirm",
  "Onboarding",
  "Live Video Check",
  "Discover & Swiping",
  "After Dark",
  "Matches & Lounge",
  "Profile",
] as const;

export type CopySection = (typeof COPY_SECTIONS)[number];

export type SiteCopyEntry = {
  key: string;
  section: CopySection;
  label: string;
  defaultValue: string;
  multiline: boolean;
};

function entry<const K extends string>(key: K, section: CopySection, label: string, defaultValue: string, multiline = false) {
  return { key, section, label, defaultValue, multiline };
}

export const SITE_COPY_CATALOG = [
  entry("meta.title", "Homepage", "Browser title", "Rating Match"),
  entry("meta.titleTemplate", "Homepage", "Browser title template", "%s · Rating Match"),
  entry("meta.description", "Homepage", "Site description", "Rating Match is looksmatched dating. A People's Rating out of 10, a 20-second live video check that locks for 30 days, and looksmatch within ±1.0. Men meet women. Public or Private pools, approximate distance, a 7-day height and weight reality audit, and an opt-in non-explicit After Dark pool.", true),
  entry("meta.socialTitle", "Homepage", "Social share title", "Rating Match"),
  entry("meta.socialDescription", "Homepage", "Social share description", "A People's Rating out of 10. Looksmatch with people who rate next to you."),
  entry("meta.logoAlt", "Homepage", "Logo alt text", "Rating Match"),

  entry("home.hero.tagline", "Homepage", "Hero tagline", "Looksmatched Dating."),
  entry("home.strip.video.title", "Homepage", "Hero strip: live video title", "Live video"),
  entry("home.strip.video.body", "Homepage", "Hero strip: live video detail", "A guided 20-second camera clip. One submission, locked for 30 days."),
  entry("home.strip.card.title", "Homepage", "Hero strip: card title", "Card #1"),
  entry("home.strip.card.body", "Homepage", "Hero strip: card detail", "That clip stays locked as the first card when you swipe."),
  entry("home.strip.rated.title", "Homepage", "Hero strip: rating title", "Rated /10"),
  entry("home.strip.rated.body", "Homepage", "Hero strip: rating detail", "People's Rating, starting from one equal-weight vote."),
  entry("home.strip.dark.title", "Homepage", "Hero strip: After Dark title", "After Dark"),
  entry("home.strip.dark.body", "Homepage", "Hero strip: After Dark detail", "An opt-in casual pool, kept non-explicit."),
  entry("home.scan.kicker", "Homepage", "Video section kicker", "Standardized live video check"),
  entry("home.scan.title", "Homepage", "Video section title", "People's Rating, out of 10."),
  entry("home.scan.lede", "Homepage", "Video section introduction", "A guided 20-second structured camera clip — look straight, turn left, turn right, smile — stays locked as Card #1. Each submitted live video check then locks for 30 days. No old uploads, and no filters.", true),
  entry("home.scan.lock", "Homepage", "Video section 30-day lock", "One submission every 30 days. After you submit a live video check, you cannot retake or replace it until those 30 days pass — no endless retakes, and no cherry-picking a better clip.", true),
  entry("home.video.1.index", "Homepage", "Video step 1 number", "01"),
  entry("home.video.1.title", "Homepage", "Video step 1 title", "Look straight"),
  entry("home.video.1.detail", "Homepage", "Video step 1 detail", "Five seconds, facing the camera."),
  entry("home.video.2.index", "Homepage", "Video step 2 number", "02"),
  entry("home.video.2.title", "Homepage", "Video step 2 title", "Turn left"),
  entry("home.video.2.detail", "Homepage", "Video step 2 detail", "A slight turn is enough."),
  entry("home.video.3.index", "Homepage", "Video step 3 number", "03"),
  entry("home.video.3.title", "Homepage", "Video step 3 title", "Turn right"),
  entry("home.video.3.detail", "Homepage", "Video step 3 detail", "Come back through center."),
  entry("home.video.4.index", "Homepage", "Video step 4 number", "04"),
  entry("home.video.4.title", "Homepage", "Video step 4 title", "Smile"),
  entry("home.video.4.detail", "Homepage", "Video step 4 detail", "A natural smile and a slight nod."),
  entry("home.video.caption", "Homepage", "Video card caption", "Card #1 · 20 seconds · locks for 30 days"),
  entry("home.example.kicker", "Homepage", "Example score kicker", "A point on the curve"),
  entry("home.example.score", "Homepage", "Example score", "7.4"),
  entry("home.example.suffix", "Homepage", "Example score suffix", "/10 example"),
  entry("home.curve.caption", "Homepage", "Bell curve caption", "People's Ratings follow a normal curve."),
  entry("home.curve.aria", "Homepage", "Bell curve description", "Normal distribution of People's Ratings from 0 to 10."),
  entry("home.curve.yourScore", "Homepage", "Bell curve midpoint label", "Your score"),
  entry("home.claim.1", "Homepage", "Rating claim 1", "Set your starting rating out of 10 when you create your profile (counts as 1 normal vote)."),
  entry("home.claim.2", "Homepage", "Rating claim 2", "Real community votes out of 10 continuously refine your score over time."),
  entry("home.claim.3", "Homepage", "Rating claim 3", "Shown publicly or kept hidden in symmetrical Public and Private pools."),
  entry("home.claim.4", "Homepage", "Rating claim 4", "Powers your looksmatch band automatically — no AI guesswork."),
  entry("home.pools.kicker", "Homepage", "Score pools kicker", "Score pools"),
  entry("home.pools.title", "Homepage", "Score pools title", "Public · Private · Symmetrical."),
  entry("home.pools.lede", "Homepage", "Score pools introduction", "Three rules, same weight. Your own profile always shows your numbers. Everyone else follows the pool you picked.", true),
  entry("home.pools.public.title", "Homepage", "Public pool title", "Public"),
  entry("home.pools.public.body", "Homepage", "Public pool body", "Your People's Rating /10 is visible on your card, and you see everyone else's rating too. Public cards also show a public Yes / No count of how many people liked or passed.", true),
  entry("home.pools.private.title", "Homepage", "Private pool title", "Private"),
  entry("home.pools.private.body", "Homepage", "Private pool body", "Your rating stays hidden from other members, and Yes / No counts stay hidden too. It is used only behind the scenes to keep your matches in your looksmatch band.", true),
  entry("home.pools.sym.title", "Homepage", "Symmetrical pool title", "Symmetrical"),
  entry("home.pools.sym.body", "Homepage", "Symmetrical pool body", "Both pools follow the exact same rule on both sides. Public members only see and match with Public members, and Private members only see and match with Private members. Nobody can hide their own score while looking at yours.", true),
  entry("home.modes.kicker", "Homepage", "Match modes kicker", "How you match"),
  entry("home.modes.title", "Homepage", "Match modes title", "Six ways through the same pool."),
  entry("home.mode.1.kicker", "Homepage", "Auto-Match kicker", "01 · Looksmatch"),
  entry("home.mode.1.title", "Homepage", "Auto-Match title", "Auto-Match"),
  entry("home.mode.1.body", "Homepage", "Auto-Match body", "People's Rating /10 pairs you with nearby, opposite-gender members inside a ±1.0 looksmatch band. Widen it to ±2.0 if you want. Your starting rating counts as one vote, and later votes keep the same weight.", true),
  entry("home.mode.2.kicker", "Homepage", "Classic Swipe kicker", "02 · The deck"),
  entry("home.mode.2.title", "Homepage", "Classic Swipe title", "Classic Swipe"),
  entry("home.mode.2.body", "Homepage", "Classic Swipe body", "Pass or like. The live video is Card #1, followed by up to 3 optional photos. Distance shows in approximate miles. A mutual like opens the chat.", true),
  entry("home.mode.3.kicker", "Homepage", "People's Rating kicker", "03 · The crowd"),
  entry("home.mode.3.title", "Homepage", "People's Rating title", "People's Rating"),
  entry("home.mode.3.body", "Homepage", "People's Rating body", "Slide a 1.0–10.0 rating on opposite-gender profiles. Each vote, including their starting rating, has equal weight. In the Public pool the average sits on the card.", true),
  entry("home.mode.4.kicker", "Homepage", "Tier Drops kicker", "04 · Weekly"),
  entry("home.mode.4.title", "Homepage", "Tier Drops title", "Tier Drops"),
  entry("home.mode.4.body", "Homepage", "Tier Drops body", "Thursday 8:00 p.m., a short list of the highest-rated people in your tier. Twelve hours to lock in. Both people have to lock before Friday 8:00 a.m.", true),
  entry("home.mode.5.kicker", "Homepage", "Random Match kicker", "05 · One tap"),
  entry("home.mode.5.title", "Homepage", "Random Match title", "Random Match"),
  entry("home.mode.5.body", "Homepage", "Random Match body", "One tap pairs you with a random admitted member of the opposite gender in your pool and opens the chat."),
  entry("home.mode.6.kicker", "Homepage", "Globe kicker", "06 · The map"),
  entry("home.mode.6.title", "Homepage", "Globe title", "3D Globe View"),
  entry("home.mode.6.body", "Homepage", "Globe body", "An optional spinning globe plots city clusters rounded to about 7 miles. It never shows a home pin."),
  entry("home.dark.kicker", "Homepage", "After Dark kicker", "After Dark"),
  entry("home.dark.title", "Homepage", "After Dark title", "A casual pool, on its own."),
  entry("home.dark.lede", "Homepage", "After Dark introduction", "After Dark is opt-in and fully separate from the main dating deck. It is non-explicit: vibe and chemistry, no nudity. People's Rating /10 is the score in this pool.", true),
  entry("home.dark.anon.title", "Homepage", "Anonymous card title", "Anonymous"),
  entry("home.dark.anon.body", "Homepage", "Anonymous card body", "You show an alias, a short headline, and an optional non-explicit photo. Your name and live video stay off the card."),
  entry("home.dark.reveal.title", "Homepage", "Mutual reveal title", "Mutual reveal"),
  entry("home.dark.reveal.body", "Homepage", "Mutual reveal body", "A match can tap Reveal Face Card. Nothing from the main profile opens until both of you do. Then the live video, bio, height, weight, and People's Rating unlock.", true),
  entry("home.dark.link.title", "Homepage", "Link card title", "Link it"),
  entry("home.dark.link.body", "Homepage", "Link card body", "Turn on the After Dark button and your normal profile card carries a pill. It previews the casual card only — alias, vibe photo, headline, and People's Rating /10.", true),
  entry("home.account.kicker", "Homepage", "Accountability kicker", "Accountability & community"),
  entry("home.account.title", "Homepage", "Accountability title", "After you meet, the record stays honest."),
  entry("home.account.lede", "Homepage", "Accountability introduction", "Men meet women, women meet men. Matching stays male-female so the product stays simple and clear: no preference menu, no extra onboarding, and nothing extra on screen. Men are matched with women, and women with men, in one scoring pool. The limit is a design choice. It is not a judgment on anyone’s lifestyle.", true),
  entry("home.audit.title", "Homepage", "Reality audit title", "7-Day Reality Audit"),
  entry("home.audit.body", "Homepage", "Reality audit body", "Height and weight are required, shown as feet, inches, and pounds. Seven days after a match — long enough to have met — either person can say whether height and weight were accurate, shorter or taller, lighter or heavier. You can audit at most about 60% of your eligible matches, once each. The tally shows up on profile cards.", true),
  entry("home.chat.title", "Homepage", "Chat and lounge title", "Chat & Lounge"),
  entry("home.chat.body", "Homepage", "Chat and lounge body", "Realtime 1:1 messages, with replies and photos, and unmatch any time. The site-wide Lounge is a live room for admitted members: names and cities, with the same hearts and replies as a DM.", true),
  entry("home.safety.kicker", "Homepage", "Safety kicker", "Safety & location privacy"),
  entry("home.safety.title", "Homepage", "Safety title", "Close enough to meet. Never exact."),
  entry("home.safety.fuzz.title", "Homepage", "Location fuzz title", "~1 mile fuzz"),
  entry("home.safety.fuzz.body", "Homepage", "Location fuzz body", "Browser location is shifted by about a mile — roughly 0.6 to 1.4 miles — before it is saved. The pin on file is never your raw GPS."),
  entry("home.safety.floor.title", "Homepage", "Distance floor title", "2-mile floor"),
  entry("home.safety.floor.body", "Homepage", "Distance floor body", "Distance on a card never shows closer than 2 miles. Near or far, the number stays approximate."),
  entry("home.safety.coords.title", "Homepage", "Coordinates title", "No raw coordinates"),
  entry("home.safety.coords.body", "Homepage", "Coordinates body", "Other members never receive your coordinates. Globe pins are rounded to about 7 miles, and home is not a dot."),
  entry("home.safety.storage.title", "Homepage", "Storage title", "Signed storage"),
  entry("home.safety.storage.body", "Homepage", "Storage body", "Live videos, extra photos, and After Dark vibe photos live in a private bucket. They open only through short-lived signed URLs."),
  entry("home.close.kicker", "Homepage", "Closing kicker", "Rating Match"),
  entry("home.close.title", "Homepage", "Closing title", "Looksmatched Dating."),
  entry("home.close.lede", "Homepage", "Closing introduction", "A People's Rating out of 10, a 20-second live video that locks for 30 days, and a casual pool when you want one."),
  entry("home.footer.brand", "Homepage", "Footer brand", "Rating Match"),
  entry("home.footer.rights", "Homepage", "Footer copyright", "© {year}"),

  entry("nav.brand", "Navigation & Buttons", "App header brand", "Rating Match"),
  entry("nav.aria", "Navigation & Buttons", "App navigation label", "App"),
  entry("nav.discover", "Navigation & Buttons", "Discover tab", "Discover"),
  entry("nav.afterDark", "Navigation & Buttons", "After Dark tab", "After Dark"),
  entry("nav.video", "Navigation & Buttons", "Video tab", "Video"),
  entry("nav.matches", "Navigation & Buttons", "Matches tab", "Matches"),
  entry("nav.profile", "Navigation & Buttons", "Profile tab", "Profile"),
  entry("nav.openApp", "Navigation & Buttons", "Open app button", "Open App"),
  entry("nav.signUp", "Navigation & Buttons", "Sign up button", "Sign Up"),
  entry("nav.signIn", "Navigation & Buttons", "Sign in button", "Sign In"),
  entry("nav.createAccount", "Navigation & Buttons", "Create account button", "Create account"),
  entry("nav.signInSubmit", "Navigation & Buttons", "Sign in submit button", "Sign in"),
  entry("nav.pleaseWait", "Navigation & Buttons", "Please wait", "Please wait"),
  entry("nav.loading", "Navigation & Buttons", "Loading", "Loading"),
  entry("nav.pass", "Navigation & Buttons", "Pass button", "Pass"),
  entry("nav.like", "Navigation & Buttons", "Like button", "Like"),
  entry("nav.send", "Navigation & Buttons", "Send button", "Send"),
  entry("nav.back", "Navigation & Buttons", "Back button", "Back"),
  entry("nav.close", "Navigation & Buttons", "Close button", "Close"),
  entry("nav.cancel", "Navigation & Buttons", "Cancel button", "Cancel"),
  entry("nav.save", "Navigation & Buttons", "Save button", "Save"),
  entry("nav.saving", "Navigation & Buttons", "Saving label", "Saving"),
  entry("nav.rate", "Navigation & Buttons", "Rate button", "Rate"),
  entry("nav.updateRating", "Navigation & Buttons", "Update rating button", "Update rating"),
  entry("nav.tryAgain", "Navigation & Buttons", "Try again button", "Try again"),
  entry("nav.globe", "Navigation & Buttons", "Globe button", "Globe"),
  entry("nav.randomMatch", "Navigation & Buttons", "Random Match button", "Random Match"),
  entry("nav.yes", "Navigation & Buttons", "Yes", "Yes"),
  entry("nav.no", "Navigation & Buttons", "No", "No"),
  entry("nav.reply", "Navigation & Buttons", "Reply button", "Reply"),
  entry("nav.heart", "Navigation & Buttons", "Heart button label", "Heart"),
  entry("nav.liveVideo", "Navigation & Buttons", "Live video badge", "Live video"),
  entry("nav.liveVideoVerified", "Navigation & Buttons", "Verified live video badge", "Live Video"),
  entry("nav.photo", "Navigation & Buttons", "Photo fallback", "Photo"),
  entry("nav.member", "Navigation & Buttons", "Member fallback name", "Member"),
  entry("nav.match", "Navigation & Buttons", "Match fallback name", "Match"),
  entry("nav.someone", "Navigation & Buttons", "Someone fallback name", "Someone"),
  entry("nav.you", "Navigation & Buttons", "You fallback name", "You"),
  entry("nav.previousPhoto", "Navigation & Buttons", "Previous photo label", "Previous photo"),
  entry("nav.nextPhoto", "Navigation & Buttons", "Next photo label", "Next photo"),
  entry("nav.playPause", "Navigation & Buttons", "Play or pause label", "Play or pause live video"),
  entry("nav.remove", "Navigation & Buttons", "Remove button", "Remove"),
  entry("nav.addPhoto", "Navigation & Buttons", "Add photo button", "Add photo"),
  entry("nav.signOut", "Navigation & Buttons", "Sign out button", "Sign out"),

  entry("shared.errorGeneric", "Popups & Modals", "Generic error", "Something went wrong. Try again."),
  entry("shared.cityNotShared", "Popups & Modals", "City hidden label", "City not shared"),
  entry("shared.aboutTwoMiles", "Popups & Modals", "Minimum distance label", "~2 mi away"),
  entry("shared.milesAway", "Popups & Modals", "Distance label", "{miles} mi away"),
  entry("shared.justNow", "Popups & Modals", "Just now", "now"),
  entry("shared.minutesShort", "Popups & Modals", "Minutes ago", "{n}m"),
  entry("shared.hoursShort", "Popups & Modals", "Hours ago", "{n}h"),
  entry("shared.pounds", "Popups & Modals", "Weight in pounds", "{n} lbs"),
  entry("shared.statureBoth", "Popups & Modals", "Height and weight line", "{height} · {weight}"),
  entry("shared.audit.height", "Popups & Modals", "Height label", "Height"),
  entry("shared.audit.weight", "Popups & Modals", "Weight label", "Weight"),
  entry("shared.audit.shorter", "Popups & Modals", "Shorter than stated", "Shorter than stated"),
  entry("shared.audit.taller", "Popups & Modals", "Taller than stated", "Taller than stated"),
  entry("shared.audit.lighter", "Popups & Modals", "Lighter than stated", "Lighter than stated"),
  entry("shared.audit.heavier", "Popups & Modals", "Heavier than stated", "Heavier than stated"),
  entry("shared.audit.accurateWord", "Popups & Modals", "Accurate", "Accurate"),
  entry("shared.audit.line", "Popups & Modals", "Audit trait line", "{label}: {detail}"),
  entry("shared.audit.accurate", "Popups & Modals", "Audit accuracy line", "{label}: {percent}% accurate"),
  entry("shared.audit.check", "Popups & Modals", "One audit check", "check"),
  entry("shared.audit.checks", "Popups & Modals", "Several audit checks", "checks"),
  entry("shared.audit.summary", "Popups & Modals", "Audit summary", "{height} · {weight} ({total} {checks})"),
  entry("shared.somewhere", "Popups & Modals", "Unknown city", "Somewhere"),
  entry("shared.unnamedCity", "Popups & Modals", "Unnamed city", "Unnamed city"),

  entry("popup.match.title", "Popups & Modals", "Match popup title", "It's a Match!"),
  entry("popup.match.body", "Popups & Modals", "Match popup body", "{name} is ready to talk."),
  entry("popup.match.send", "Popups & Modals", "Match popup primary button", "Send a message"),
  entry("popup.match.browse", "Popups & Modals", "Match popup secondary button", "Keep browsing"),
  entry("popup.match.aria", "Popups & Modals", "Match popup label", "It's a match"),
  entry("popup.dark.title", "Popups & Modals", "After Dark match title", "It's a Match"),
  entry("popup.dark.body", "Popups & Modals", "After Dark match body", "{name} liked you back. You're still anonymous."),
  entry("popup.dark.open", "Popups & Modals", "After Dark match primary button", "Open chat"),
  entry("popup.audit.title", "Popups & Modals", "Reality Audit dialog title", "Reality Audit"),
  entry("popup.audit.aria", "Popups & Modals", "Reality Audit dialog label", "Reality Audit"),
  entry("popup.audit.body", "Popups & Modals", "Reality Audit dialog body", "You've had a week. Was their stated height and weight what you saw in person? You can audit at most about 60% of matches that are at least 7 days old, and only once each.", true),
  entry("popup.audit.submit", "Popups & Modals", "Submit audit button", "Submit audit"),
  entry("popup.darkCard.aria", "Popups & Modals", "After Dark preview label", "After Dark card"),
  entry("popup.darkCard.kicker", "Popups & Modals", "After Dark preview kicker", "After Dark · Non-explicit"),
  entry("popup.darkCard.empty", "Popups & Modals", "Missing vibe line", "No vibe line yet."),
  entry("popup.darkCard.note", "Popups & Modals", "After Dark preview note", "A separate casual card. No nudity. People's Rating /10."),
  entry("popup.photo.shared", "Popups & Modals", "Shared photo alt", "Shared photo"),
  entry("popup.photo.full", "Popups & Modals", "Full size photo alt", "Full size"),
  entry("popup.extra.alt", "Popups & Modals", "Extra photo alt", "Extra photo"),

  entry("auth.meta.confirming", "Auth & Email Confirm", "Confirming page title", "Confirming email"),
  entry("auth.meta.confirmed", "Auth & Email Confirm", "Confirmed page title", "Email confirmed"),
  entry("auth.welcome", "Auth & Email Confirm", "Welcome headline", "Welcome in."),
  entry("auth.lede", "Auth & Email Confirm", "Welcome introduction", "Men meet women. A live video check comes right after your profile."),
  entry("auth.email", "Auth & Email Confirm", "Email field", "Email"),
  entry("auth.password", "Auth & Email Confirm", "Password field", "Password"),
  entry("auth.err.email", "Auth & Email Confirm", "Invalid email", "Enter a valid email."),
  entry("auth.err.password", "Auth & Email Confirm", "Short password", "Use at least 8 characters."),
  entry("auth.err.session", "Auth & Email Confirm", "Session not saved", "Signed in, but the session was not saved. Tap the button again."),
  entry("auth.err.config", "Auth & Email Confirm", "Supabase missing", "Supabase environment variables are not available in this build."),
  entry("auth.info.confirmEmail", "Auth & Email Confirm", "Check email notice", "Check your email to confirm the account, then sign in."),
  entry("auth.forgot.link", "Auth & Email Confirm", "Forgot password link", "Forgot password?"),
  entry("auth.forgot.title", "Auth & Email Confirm", "Forgot password title", "Reset your password"),
  entry("auth.forgot.body", "Auth & Email Confirm", "Forgot password body", "We'll email you a link to choose a new password.", true),
  entry("auth.forgot.send", "Auth & Email Confirm", "Send reset link", "Send reset link"),
  entry("auth.forgot.sent", "Auth & Email Confirm", "Reset link sent", "Check your email for the password reset link."),
  entry("auth.forgot.back", "Auth & Email Confirm", "Back to sign in", "Back to sign in"),
  entry("auth.gate.supabase", "Auth & Email Confirm", "Supabase not configured", "Supabase is not configured"),
  entry("auth.gate.signIn", "Auth & Email Confirm", "Redirect to sign in", "Taking you to sign in"),
  entry("auth.gate.video", "Auth & Email Confirm", "Video required loader", "A current live video opens Discover"),
  entry("auth.confirm.checkingTitle", "Auth & Email Confirm", "Confirming headline", "Confirming your email…"),
  entry("auth.confirm.checkingBody", "Auth & Email Confirm", "Confirming body", "One moment while Rating Match finishes signing you up."),
  entry("auth.confirm.thanksSession", "Auth & Email Confirm", "Thanks headline with session", "Thanks for signing up!"),
  entry("auth.confirm.thanks", "Auth & Email Confirm", "Thanks headline", "You're confirmed — thanks for signing up!"),
  entry("auth.confirm.email", "Auth & Email Confirm", "Email confirmed line", "Your email is confirmed."),
  entry("auth.confirm.sessionBody", "Auth & Email Confirm", "Continue setup body", "Welcome to Rating Match. Set up your profile next. The live video check comes right after.", true),
  entry("auth.confirm.signInBody", "Auth & Email Confirm", "Sign in after confirm body", "Sign in to Rating Match to finish your profile. If this link opened in Mail, the button below takes you there.", true),
  entry("auth.confirm.continue", "Auth & Email Confirm", "Continue to setup", "Continue to setup"),
  entry("auth.confirm.signIn", "Auth & Email Confirm", "Sign in to Rating Match", "Sign in to Rating Match"),
  entry("auth.confirm.expiredTitle", "Auth & Email Confirm", "Expired link headline", "This link didn't work"),
  entry("auth.confirm.expiredBody", "Auth & Email Confirm", "Expired link body", "This confirmation link may have already been used or it expired. Sign in if you already confirmed your email.", true),
  entry("auth.confirm.backHome", "Auth & Email Confirm", "Back to site", "Back to ratingmatch.com"),
  entry("auth.confirm.backBrand", "Auth & Email Confirm", "Back to Rating Match", "Back to Rating Match"),

  entry("onboarding.title", "Onboarding", "Onboarding headline", "Your profile"),
  entry("onboarding.lede", "Onboarding", "Onboarding introduction", "Men match with women, and women match with men. Height and weight are required. The next step is a 20-second live video check.", true),
  entry("onboarding.displayName", "Onboarding", "Display name field", "Display name"),
  entry("onboarding.man", "Onboarding", "Man", "Man"),
  entry("onboarding.woman", "Onboarding", "Woman", "Woman"),
  entry("onboarding.birthYear", "Onboarding", "Birth year field", "Birth year"),
  entry("onboarding.city", "Onboarding", "City field", "City"),
  entry("onboarding.region", "Onboarding", "State or region field", "State / region"),
  entry("onboarding.locationSaved", "Onboarding", "Location saved", "Approximate location saved."),
  entry("onboarding.bio", "Onboarding", "Bio field", "Bio"),
  entry("onboarding.bioHint", "Onboarding", "Bio hint", "Optional, short."),
  entry("onboarding.pool.public.title", "Onboarding", "Public pool option", "Public Score Pool"),
  entry("onboarding.pool.public.body", "Onboarding", "Public pool option detail", "Show your /10 and meet Public members. Cards also show a public Yes / No count of likes and passes.", true),
  entry("onboarding.pool.private.title", "Onboarding", "Private pool option", "Private Score Pool"),
  entry("onboarding.pool.private.body", "Onboarding", "Private pool option detail", "Hide your /10 and Yes / No counts. Your rating still powers Looksmatch with Private members.", true),
  entry("onboarding.continue", "Onboarding", "Continue button", "Continue to live video"),
  entry("onboarding.err.name", "Onboarding", "Name error", "Add a display name."),
  entry("onboarding.err.gender", "Onboarding", "Gender error", "Choose Man or Woman. Matching is male-female only."),
  entry("onboarding.err.age", "Onboarding", "Age error", "You need to be 18 or older."),
  entry("onboarding.err.place", "Onboarding", "City error", "Add a city and state or region."),
  entry("onboarding.err.height", "Onboarding", "Height missing", "Add your height."),
  entry("onboarding.err.heightCheck", "Onboarding", "Height invalid", "Check the height."),
  entry("onboarding.err.weight", "Onboarding", "Weight error", "Weight needs to be between 70 and 600 lbs."),
  entry("onboarding.rating.label", "Onboarding", "Initial rating label", "Initial Rating /10"),
  entry("onboarding.rating.aria", "Onboarding", "Initial rating slider label", "Initial Rating"),
  entry("onboarding.rating.copy", "Onboarding", "Initial rating explanation", "Set your starting rating out of 10. It counts as 1 normal vote — weighted no more than anyone else's — and adjusts over time as other members vote.", true),
  entry("onboarding.location.use", "Onboarding", "Use location button", "Use My Location"),
  entry("onboarding.location.finding", "Onboarding", "Finding location", "Finding location…"),
  entry("onboarding.location.none", "Onboarding", "No location service", "This browser has no location service. City and region are enough to continue."),
  entry("onboarding.location.blocked", "Onboarding", "Location blocked", "Location timed out or was blocked. You can continue with city and region."),
  entry("onboarding.location.note", "Onboarding", "Location privacy note", "Your pin is automatically offset ~1 mile for safety — we never store or show your exact location.", true),
  entry("onboarding.feet", "Onboarding", "Feet field", "Feet"),
  entry("onboarding.inches", "Onboarding", "Inches field", "Inches"),
  entry("onboarding.weight", "Onboarding", "Weight field", "Weight"),
  entry("onboarding.feetPlaceholder", "Onboarding", "Feet placeholder", "ft"),
  entry("onboarding.inchesPlaceholder", "Onboarding", "Inches placeholder", "in"),
  entry("onboarding.weightPlaceholder", "Onboarding", "Weight placeholder", "lbs"),
  entry("onboarding.feetOption", "Onboarding", "Feet option", "{n} ft"),
  entry("onboarding.inchesOption", "Onboarding", "Inches option", "{n} in"),

  entry("scan.title", "Live Video Check", "Screen title", "Live video"),
  entry("scan.headline", "Live Video Check", "Intro headline", "A live video check."),
  entry("scan.lede", "Live Video Check", "Intro body", "Twenty seconds on camera: look straight, turn left, turn right, then a natural smile and a slight nod. The clip becomes Card #1. Nothing is taken from your gallery.", true),
  entry("scan.current", "Live Video Check", "Video still current", "Your live video is current for {duration}."),
  entry("scan.refresh", "Live Video Check", "Video needs refresh", "Your live video check needs a refresh."),
  entry("scan.admits", "Live Video Check", "Admission note", "A finished live video admits you for 30 days. That submission then locks until the window ends."),
  entry("scan.lockNotice.kicker", "Live Video Check", "Pre-submit lock kicker", "Before you submit"),
  entry("scan.lockNotice.title", "Live Video Check", "Pre-submit lock title", "This live video check locks for 30 days"),
  entry("scan.lockNotice.body", "Live Video Check", "Pre-submit lock body", "Once submitted, you cannot retake or replace it until 30 days pass. One submission every 30 days.", true),
  entry("scan.locked.kicker", "Live Video Check", "Locked status kicker", "30-day lock"),
  entry("scan.locked.badge", "Live Video Check", "Locked video badge", "Locked"),
  entry("scan.locked.titleOne", "Live Video Check", "Locked for one day", "Locked for 1 day"),
  entry("scan.locked.titleMany", "Live Video Check", "Locked for several days", "Locked for {days} days"),
  entry("scan.locked.titleFallback", "Live Video Check", "Locked fallback title", "Locked"),
  entry("scan.locked.detail", "Live Video Check", "Locked detail", "This submitted live video check cannot be retaken or replaced until it unlocks."),
  entry("scan.starting", "Live Video Check", "Starting rating note", "Starting rating {score}/10 already counts as 1 vote."),
  entry("scan.rerecord", "Live Video Check", "Re-record button", "Re-record live video"),
  entry("scan.begin", "Live Video Check", "Begin button", "Begin live video"),
  entry("scan.step", "Live Video Check", "Step counter", "Step {step} of 4"),
  entry("scan.step1.title", "Live Video Check", "Record step 1 title", "Look straight ahead"),
  entry("scan.step1.detail", "Live Video Check", "Record step 1 detail", "Face the camera. A poster frame is captured during this step."),
  entry("scan.step2.title", "Live Video Check", "Record step 2 title", "Turn slightly left"),
  entry("scan.step2.detail", "Live Video Check", "Record step 2 detail", "A small turn is enough."),
  entry("scan.step3.title", "Live Video Check", "Record step 3 title", "Turn slightly right"),
  entry("scan.step3.detail", "Live Video Check", "Record step 3 detail", "Come back through center."),
  entry("scan.step4.title", "Live Video Check", "Record step 4 title", "Natural smile & slight nod"),
  entry("scan.step4.detail", "Live Video Check", "Record step 4 detail", "Smile, then give a slight nod."),
  entry("scan.face.yes", "Live Video Check", "Face detected", "Face detected"),
  entry("scan.face.center", "Live Video Check", "Center face prompt", "Center your face in the oval"),
  entry("scan.preview.kicker", "Live Video Check", "Preview kicker", "Preview"),
  entry("scan.preview.title", "Live Video Check", "Preview title", "Your live video"),
  entry("scan.preview.body", "Live Video Check", "Preview body", "This is the clip other members will see. It loops with the sound off."),
  entry("scan.fallback.kicker", "Live Video Check", "Camera backup kicker", "Camera backup"),
  entry("scan.fallback.title", "Live Video Check", "Camera backup title", "Record up to 30 seconds"),
  entry("scan.fallback.body", "Live Video Check", "Camera backup body", "This browser cannot record inside the page. Use the camera below: look straight, turn left, turn right, then smile. Keep it to 30 seconds.", true),
  entry("scan.ready.kicker", "Live Video Check", "Ready kicker", "20 seconds · 4 steps"),
  entry("scan.ready.title", "Live Video Check", "Ready title", "Live video check"),
  entry("scan.ready.body", "Live Video Check", "Ready body", "Look straight, turn left, turn right, then smile and nod, with your face in the oval. The clip stops itself. Nothing is uploaded until you submit.", true),
  entry("scan.face.rejected", "Live Video Check", "No face message", "No face detected — please re-record with your face visible in good lighting."),
  entry("scan.face.unavailable", "Live Video Check", "Face check unavailable", "The face check couldn't load, so this video can't be submitted yet."),
  entry("scan.face.checking", "Live Video Check", "Checking face", "Checking that your face is in the video…"),
  entry("scan.face.loadError", "Live Video Check", "Face check load error", "The face check couldn't load. Retry it — a clip without a visible face can't be submitted."),
  entry("scan.fallback.file", "Live Video Check", "Camera file label", "Record with the camera"),
  entry("scan.face.retry", "Live Video Check", "Retry face check", "Retry face check"),
  entry("scan.face.retrying", "Live Video Check", "Retrying face check", "Retrying face check…"),
  entry("scan.submit", "Live Video Check", "Submit button", "Submit live video"),
  entry("scan.uploading", "Live Video Check", "Uploading", "Uploading…"),
  entry("scan.checkingFace", "Live Video Check", "Checking face button", "Checking face…"),
  entry("scan.chooseAgain", "Live Video Check", "Choose again", "Choose again"),
  entry("scan.rerecordShort", "Live Video Check", "Re-record short", "Re-record"),
  entry("scan.start", "Live Video Check", "Start button", "Start live video"),
  entry("scan.startingCamera", "Live Video Check", "Starting camera", "Starting camera…"),
  entry("scan.err.empty", "Live Video Check", "Empty recording", "The recording was empty. Tap Start and try again."),
  entry("scan.err.view", "Live Video Check", "Camera view not ready", "The camera view is not ready. Tap Try again."),
  entry("scan.err.noVideo", "Live Video Check", "Camera sent no video", "The camera opened but sent no video. Tap Try again."),
  entry("scan.err.cannotRecord", "Live Video Check", "Cannot record in page", "This browser cannot record in the page. Use the camera button below."),
  entry("scan.err.stopped", "Live Video Check", "Recording stopped", "This browser stopped the recording. Use the camera button below."),
  entry("scan.err.tooBig", "Live Video Check", "Clip too large", "That clip is over 25 MB. Record a shorter one."),
  entry("scan.err.type", "Live Video Check", "Unsupported clip", "Use an MP4, WebM, or MOV clip from the camera."),
  entry("scan.err.tooLong", "Live Video Check", "Clip too long", "Keep the clip to 30 seconds or less."),
  entry("scan.err.clipSlow", "Live Video Check", "Clip load timeout", "The clip took too long to load."),
  entry("scan.err.clipRead", "Live Video Check", "Clip unreadable", "Could not read that clip."),
  entry("scan.err.poster", "Live Video Check", "Poster capture failed", "Could not capture the poster"),
  entry("scan.err.faceLoad", "Live Video Check", "Face check failed", "Face check couldn't load"),
  entry("scan.camera.blocked", "Live Video Check", "Camera blocked", "Camera access was blocked. In Safari, allow the camera for ratingmatch.com, then tap Try again."),
  entry("scan.camera.security", "Live Video Check", "Camera security error", "Safari blocked the camera. Open https://ratingmatch.com in Safari and allow camera access."),
  entry("scan.camera.missing", "Live Video Check", "No camera", "No camera was found on this device."),
  entry("scan.camera.busy", "Live Video Check", "Camera busy", "The camera is busy in another app. Close it, then tap Try again."),
  entry("scan.camera.constraints", "Live Video Check", "Camera settings rejected", "This camera rejected the video settings. Tap Try again."),
  entry("scan.camera.generic", "Live Video Check", "Camera could not start", "The camera could not start. Tap Try again."),

  entry("discover.title", "Discover & Swiping", "Discover title", "Discover"),
  entry("discover.tab.auto", "Discover & Swiping", "Auto-Match tab", "Auto-Match"),
  entry("discover.tab.swipe", "Discover & Swiping", "Swipe tab", "Swipe"),
  entry("discover.tab.drops", "Discover & Swiping", "Tier Drops tab", "Tier Drops"),
  entry("discover.tab.rate", "Discover & Swiping", "People's Rating tab", "People's Rating"),
  entry("discover.radius.10", "Discover & Swiping", "10 mile filter", "10 mi"),
  entry("discover.radius.25", "Discover & Swiping", "25 mile filter", "25 mi"),
  entry("discover.radius.50", "Discover & Swiping", "50 mile filter", "50 mi"),
  entry("discover.radius.any", "Discover & Swiping", "Any distance filter", "Any"),
  entry("discover.band.kicker", "Discover & Swiping", "Looksmatch kicker", "Looksmatch"),
  entry("discover.band.title", "Discover & Swiping", "Band title", "Your band is ±{band}"),
  entry("discover.band.body", "Discover & Swiping", "Band explanation", "Auto-Match pairs nearby, opposite-gender members in your pool whose People's Rating sits inside the band. Every vote has the same weight, including the starting rating. Yours is {score}.", true),
  entry("discover.band.unset", "Discover & Swiping", "Score not set", "not set yet"),
  entry("discover.band.point", "Discover & Swiping", "Band width button", "±{band} pt"),
  entry("discover.band.find", "Discover & Swiping", "Find looksmatch button", "Find My Looksmatch"),
  entry("discover.band.empty", "Discover & Swiping", "No looksmatch nearby", "Nobody in your looksmatch band is nearby right now. Widen the band or the distance."),
  entry("discover.band.waiting", "Discover & Swiping", "Several intros waiting", "{count} looksmatch intros are waiting in Matches."),
  entry("discover.random.empty", "Discover & Swiping", "No random match", "No new random match is free in your pool right now."),
  entry("discover.loadingDeck", "Discover & Swiping", "Loading the deck", "Loading the deck…"),
  entry("discover.emptyDeck.title", "Discover & Swiping", "Empty deck title", "The deck is clear"),
  entry("discover.emptyDeck.body", "Discover & Swiping", "Empty deck body", "Everyone nearby in your pool has already been swiped. Try a wider radius."),
  entry("discover.loadingPeople", "Discover & Swiping", "Finding people", "Finding people…"),
  entry("discover.emptyPeople.title", "Discover & Swiping", "Empty radius title", "No one in this radius"),
  entry("discover.emptyPeople.body", "Discover & Swiping", "Empty radius body", "Try Any, or check back after more live videos land in your pool."),
  entry("discover.drops.open", "Discover & Swiping", "Lock-in window label", "Lock-in window"),
  entry("discover.drops.next", "Discover & Swiping", "Next drop label", "Next drop"),
  entry("discover.drops.hours", "Discover & Swiping", "Hours left to lock in", "{hours}h left to lock in"),
  entry("discover.drops.tonight", "Discover & Swiping", "Drop tonight", "Tonight at 8:00 p.m."),
  entry("discover.drops.thursday", "Discover & Swiping", "Drop in several days", "Thursday in {days}d"),
  entry("discover.drops.body", "Discover & Swiping", "Tier drop explanation", "Thursday 8:00 p.m. local, the highest-rated people in your tier arrive. You have until Friday 8:00 a.m. If you both lock in, it's a match.", true),
  entry("discover.drops.lock", "Discover & Swiping", "Lock in button", "Lock In"),
  entry("discover.drops.locked", "Discover & Swiping", "Locked in", "Locked in"),
  entry("discover.drops.note", "Discover & Swiping", "Waiting for the other lock", "Locked in. If they lock you too before the window closes, it's a match."),
  entry("discover.drops.empty.title", "Discover & Swiping", "No drop title", "No drop is open"),
  entry("discover.drops.empty.body", "Discover & Swiping", "No drop body", "When Thursday 8:00 p.m. arrives, your short list will land here for twelve hours."),
  entry("discover.privatePool", "Discover & Swiping", "Private pool chip", "Private pool"),
  entry("discover.peoplesVotes", "Discover & Swiping", "People's Rating chip", "People's {score}/10 · {count} {votes}"),
  entry("discover.vote", "Discover & Swiping", "One vote", "vote"),
  entry("discover.votes", "Discover & Swiping", "Several votes", "votes"),
  entry("discover.yesNo", "Discover & Swiping", "Yes and no counts", "{yes} Yes · {no} No"),
  entry("discover.yesNoAria", "Discover & Swiping", "Yes and no description", "{yes} Yes, {no} No"),
  entry("discover.rate.label", "Discover & Swiping", "Rate slider label", "Rate /10"),
  entry("discover.rate.aria", "Discover & Swiping", "Rate slider name", "People's Rating"),
  entry("discover.rate.privateSaved", "Discover & Swiping", "Private rating saved", "Saved. Crowd scores stay hidden in the Private pool."),
  entry("discover.rate.saved", "Discover & Swiping", "Public rating saved", "People's {score} · {count} votes"),
  entry("discover.band.nearby", "Discover & Swiping", "Nearby band", "Nearby · ≤10 mi"),
  entry("discover.band.local", "Discover & Swiping", "Local band", "Local · 10–25 mi"),
  entry("discover.band.metro", "Discover & Swiping", "Metro band", "Metro · 25–50 mi"),
  entry("discover.band.further", "Discover & Swiping", "Further band", "Further out"),
  entry("discover.globe.loading", "Discover & Swiping", "Opening the globe", "Opening the globe…"),
  entry("discover.globe.aria", "Discover & Swiping", "Globe description", "Globe of approximate member cities"),
  entry("discover.globe.member", "Discover & Swiping", "One globe member", "member"),
  entry("discover.globe.members", "Discover & Swiping", "Several globe members", "members"),
  entry("discover.globe.count", "Discover & Swiping", "Globe member count", "{n} {label}"),
  entry("discover.globe.note", "Discover & Swiping", "Globe privacy note", "Pins are city clusters rounded to about 7 miles. Exact coordinates are never shown."),
  entry("discover.alt.member", "Discover & Swiping", "Member photo alt", "Member"),

  entry("dark.title", "After Dark", "Screen title", "Casual pool · non-explicit"),
  entry("dark.kicker", "After Dark", "Board kicker", "Non-explicit · no nudity"),
  entry("dark.headline", "After Dark", "Board headline", "After Dark"),
  entry("dark.lede", "After Dark", "Board introduction", "A casual pool kept separate from Discover. Anonymous until you both reveal. People's Rating /10 only.", true),
  entry("dark.edit", "After Dark", "Edit card link", "Edit your card"),
  entry("dark.tab.discover", "After Dark", "Discover tab", "Discover"),
  entry("dark.tab.rate", "After Dark", "Rate tab", "Rate"),
  entry("dark.tab.matches", "After Dark", "Matches tab", "Matches"),
  entry("dark.aliasFallback", "After Dark", "Alias fallback", "After Dark"),
  entry("dark.emptyVibe", "After Dark", "Missing vibe line", "No vibe line yet."),
  entry("dark.loadingDeck", "After Dark", "Loading deck", "Loading the casual deck…"),
  entry("dark.emptyDeck.title", "After Dark", "Empty deck title", "The casual deck is clear"),
  entry("dark.emptyDeck.body", "After Dark", "Empty deck body", "Everyone opted in nearby has already been swiped. Try a wider radius."),
  entry("dark.loadingRate", "After Dark", "Loading people to rate", "Finding people to rate…"),
  entry("dark.emptyRate.title", "After Dark", "Nobody to rate title", "No one to rate yet"),
  entry("dark.emptyRate.body", "After Dark", "Nobody to rate body", "When more people opt into After Dark nearby, their cards will land here. Ratings are a crowd /10 only."),
  entry("dark.loadingMatches", "After Dark", "Loading matches", "Loading matches…"),
  entry("dark.status.revealed", "After Dark", "Face cards revealed", "Face Cards revealed"),
  entry("dark.status.queued", "After Dark", "Face card queued", "Face Card queued"),
  entry("dark.status.anon", "After Dark", "Anonymous status", "Anonymous"),
  entry("dark.emptyMatches.title", "After Dark", "No matches title", "No casual matches yet"),
  entry("dark.emptyMatches.body", "After Dark", "No matches body", "A mutual like in Discover opens an anonymous chat. Names stay off until you both reveal."),
  entry("dark.opening", "After Dark", "Opening chat", "Opening chat…"),
  entry("dark.backMatches", "After Dark", "Back to matches label", "Back to matches"),
  entry("dark.card.face", "After Dark", "Face card label", "Face Card"),
  entry("dark.card.anon", "After Dark", "Anonymous card label", "After Dark card"),
  entry("dark.unlocked", "After Dark", "Face card unlocked", "Face Card unlocked"),
  entry("dark.hiddenScore", "After Dark", "Private score hidden", "People's Rating stays hidden. This member is in the Private pool."),
  entry("dark.peoplesChip", "After Dark", "Revealed People's chip", "People's {score}/10"),
  entry("dark.queuedNote", "After Dark", "Waiting to reveal", "Face Card queued — waiting for them to reveal."),
  entry("dark.reveal", "After Dark", "Reveal button", "Reveal Face Card"),
  entry("dark.messagePlaceholder", "After Dark", "Message placeholder", "Message"),
  entry("dark.err.length", "After Dark", "Message too long", "Messages need to be 2,000 characters or fewer."),
  entry("dark.rate.label", "After Dark", "Rating slider label", "People's Rating /10"),
  entry("dark.peoplesEmpty", "After Dark", "Empty People's score", "People's —/10"),
  entry("dark.peoplesScore", "After Dark", "People's score", "People's {score}/10"),
  entry("dark.peoplesCount", "After Dark", "People's score with votes", "People's {score}/10 · {count}"),
  entry("dark.settings.kicker", "After Dark", "Settings kicker", "Non-explicit · SFW"),
  entry("dark.settings.title", "After Dark", "Settings title", "After Dark / Casual Pool"),
  entry("dark.settings.body", "After Dark", "Settings body", "A separate opt-in pool from your main dating deck. Casual vibe only — no explicit nudity. People's Rating /10 is the score. A current live video check is what lets other people see the card.", true),
  entry("dark.settings.score", "After Dark", "Your After Dark score", "Your People's {score}/10 · {count}"),
  entry("dark.settings.inPool", "After Dark", "Already opted in", "In the casual pool"),
  entry("dark.settings.optIn", "After Dark", "Opt in button", "Opt in to After Dark"),
  entry("dark.settings.alias", "After Dark", "Alias field", "Alias"),
  entry("dark.settings.aliasPlaceholder", "After Dark", "Alias placeholder", "Optional anonymous name"),
  entry("dark.settings.aliasHint", "After Dark", "Alias hint", "Leave the alias blank and the pool uses a short anonymous tag."),
  entry("dark.settings.headline", "After Dark", "Vibe headline field", "Vibe headline"),
  entry("dark.settings.headlinePlaceholder", "After Dark", "Vibe headline placeholder", "A short non-explicit line"),
  entry("dark.settings.replacePhoto", "After Dark", "Replace vibe photo", "Replace vibe photo"),
  entry("dark.settings.addPhoto", "After Dark", "Add vibe photo", "Add vibe photo"),
  entry("dark.settings.removePhoto", "After Dark", "Remove vibe photo", "Remove photo"),
  entry("dark.settings.photoHint", "After Dark", "Vibe photo hint", "Optional. Keep it non-explicit. Stored privately in your scan folder."),
  entry("dark.settings.linkJoin", "After Dark", "Link card while joining", "Link my After Dark card on my main profile"),
  entry("dark.settings.linkProfile", "After Dark", "Link card on profile", "Show After Dark card button on my normal profile"),
  entry("dark.settings.joined", "After Dark", "Joined confirmation", "You're in After Dark."),
  entry("dark.settings.saved", "After Dark", "Card saved", "After Dark card saved."),
  entry("dark.settings.join", "After Dark", "Join button", "Join After Dark"),
  entry("dark.settings.save", "After Dark", "Save alias button", "Save alias and headline"),
  entry("dark.err.photoType", "After Dark", "Photo type error", "Use a JPEG, PNG, or WebP."),
  entry("dark.err.photoSize", "After Dark", "Vibe photo size error", "The vibe photo needs to be under 5 MB."),

  entry("matches.title", "Matches & Lounge", "Matches title", "Matches"),
  entry("matches.loungeTitle", "Matches & Lounge", "Lounge title", "Lounge"),
  entry("matches.dms", "Matches & Lounge", "DMs tab", "DMs"),
  entry("matches.lounge", "Matches & Lounge", "Lounge tab", "Lounge"),
  entry("matches.sayHello", "Matches & Lounge", "Empty preview", "Say hello"),
  entry("matches.empty.title", "Matches & Lounge", "No matches title", "No matches yet"),
  entry("matches.empty.body", "Matches & Lounge", "No matches body", "Auto-Match, a mutual like, a tier lock-in, or Random Match will land here."),
  entry("matches.opening", "Matches & Lounge", "Opening chat", "Opening chat…"),
  entry("matches.missing", "Matches & Lounge", "Match unavailable", "This match is not available."),
  entry("matches.unmatch", "Matches & Lounge", "Unmatch button", "Unmatch"),
  entry("matches.modeLine", "Matches & Lounge", "Match mode line", "{mode} match"),
  entry("matches.audit.done", "Matches & Lounge", "Audit submitted", "Reality Audit submitted"),
  entry("matches.audit.open", "Matches & Lounge", "Open reality audit", "Reality Audit"),
  entry("matches.audit.unlockOne", "Matches & Lounge", "Audit unlocks in one day", "Reality Audit unlocks in {days} day"),
  entry("matches.audit.unlockMany", "Matches & Lounge", "Audit unlocks in several days", "Reality Audit unlocks in {days} days"),
  entry("matches.audit.wait", "Matches & Lounge", "Audit wait note", "Reality Audit opens after seven days, once there has been time to meet in person."),
  entry("matches.photoLimit", "Matches & Lounge", "Photo size error", "Photos need to be under 10 MB."),
  entry("matches.sendPhoto", "Matches & Lounge", "Send a photo label", "Send a photo"),
  entry("matches.placeholder", "Matches & Lounge", "Message placeholder", "Message"),
  entry("matches.chatTitle", "Matches & Lounge", "Chat title fallback", "Match"),
  entry("lounge.quiet", "Matches & Lounge", "Quiet lounge", "The lounge is quiet"),
  entry("lounge.online", "Matches & Lounge", "People here", "{count} here · {names}"),
  entry("lounge.replying", "Matches & Lounge", "Replying banner", "Replying to {name}: {body}"),
  entry("lounge.cancelReply", "Matches & Lounge", "Cancel reply label", "Cancel reply"),
  entry("lounge.placeholder", "Matches & Lounge", "Lounge placeholder", "Talk about the pool"),
  entry("lounge.quote", "Matches & Lounge", "Quoted lounge line", "{name}: {body}"),

  entry("profile.title", "Profile", "Profile title", "Profile"),
  entry("profile.scoreSuffix", "Profile", "Score suffix", "/10"),
  entry("profile.poolLine", "Profile", "Pool word", "{pool} pool"),
  entry("profile.pool.public", "Profile", "Public pool word", "Public"),
  entry("profile.pool.private", "Profile", "Private pool word", "Private"),
  entry("profile.starting", "Profile", "Starting rating note", "Starting rating {score}/10 counts as 1 vote."),
  entry("profile.privateNote", "Profile", "Private pool note", "Your People's Rating stays on your profile. Other Private-pool members do not see it or your Yes / No counts.", true),
  entry("profile.curve", "Profile", "Profile curve caption", "Your People's Rating on the curve."),
  entry("profile.expires", "Profile", "Video expiry", "Live video expires in {duration}"),
  entry("profile.lockedOne", "Profile", "Locked until one day", "Locked until {date} (1 day left)"),
  entry("profile.lockedMany", "Profile", "Locked until several days", "Locked until {date} ({days} days left)"),
  entry("profile.record", "Profile", "Record video button", "Record live video"),
  entry("profile.publicScore", "Profile", "Public score button", "Public Score"),
  entry("profile.privateScore", "Profile", "Private score button", "Private Score"),
  entry("profile.publicHelp", "Profile", "Public pool help", "Public cards show a public Yes / No count of how many people liked or passed, next to People's Rating.", true),
  entry("profile.privateHelp", "Profile", "Private pool help", "Private pool keeps People's Rating and Yes / No counts hidden from other members."),
  entry("profile.displayName", "Profile", "Display name field", "Display name"),
  entry("profile.city", "Profile", "City field", "City"),
  entry("profile.region", "Profile", "State or region field", "State / region"),
  entry("profile.bio", "Profile", "Bio field", "Bio"),
  entry("profile.saved", "Profile", "Profile saved", "Profile saved."),
  entry("profile.save", "Profile", "Save profile button", "Save profile"),
  entry("profile.err.place", "Profile", "City error", "City and region are required."),
  entry("profile.photos.title", "Profile", "Extra photos title", "Additional Photos (up to 3)"),
  entry("profile.photos.body", "Profile", "Extra photos body", "The live video stays locked in slot 1. These photos are optional and only appear after it."),
  entry("profile.photos.size", "Profile", "Extra photo size error", "Each extra photo needs to be under 5 MB."),
] as const;

export type SiteCopyKey = (typeof SITE_COPY_CATALOG)[number]["key"];

const COPY_BY_KEY = new Map<string, SiteCopyEntry>(SITE_COPY_CATALOG.map((item) => [item.key, item]));

const seen = new Set<string>();
for (const item of SITE_COPY_CATALOG) {
  if (seen.has(item.key)) throw new Error(`Duplicate site copy key: ${item.key}`);
  seen.add(item.key);
}

export type CopyVars = Record<string, string | number | null | undefined>;
export type CopyFn = (key: SiteCopyKey, vars?: CopyVars) => string;

export type SiteReplacementRule = {
  id?: string;
  find_text: string;
  replace_text: string;
  case_sensitive: boolean;
  sort_order: number;
};

export function getCopyEntry(key: SiteCopyKey): SiteCopyEntry {
  const item = COPY_BY_KEY.get(key);
  if (!item) throw new Error(`Unknown site copy key: ${key}`);
  return item;
}

export function catalogDefault(key: SiteCopyKey) {
  return getCopyEntry(key).defaultValue;
}

export function fillTemplate(text: string, vars?: CopyVars) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    return value == null ? match : String(value);
  });
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function applyReplacements(text: string, rules: readonly SiteReplacementRule[]) {
  if (!text || rules.length === 0) return text;
  const ordered = [...rules].filter((rule) => rule.find_text).sort((a, b) => a.sort_order - b.sort_order);
  let out = text;
  for (const rule of ordered) {
    if (rule.case_sensitive) {
      if (!out.includes(rule.find_text)) continue;
      out = out.split(rule.find_text).join(rule.replace_text);
      continue;
    }
    const pattern = new RegExp(escapeRegExp(rule.find_text), "gi");
    out = out.replace(pattern, () => rule.replace_text);
  }
  return out;
}

const EMPTY_RULES: readonly SiteReplacementRule[] = [];

export function resolveCopy(
  key: SiteCopyKey,
  overrides: Readonly<Record<string, string>>,
  rules: readonly SiteReplacementRule[] = EMPTY_RULES,
  vars?: CopyVars,
) {
  const fallback = getCopyEntry(key).defaultValue;
  const raw = Object.prototype.hasOwnProperty.call(overrides, key) ? overrides[key] ?? fallback : fallback;
  return fillTemplate(applyReplacements(raw, rules), vars);
}

export function defaultCopy(key: SiteCopyKey, vars?: CopyVars) {
  return resolveCopy(key, {}, EMPTY_RULES, vars);
}

export function catalogOutputs(overrides: Readonly<Record<string, string>>, rules: readonly SiteReplacementRule[]) {
  const values = new Set<string>();
  for (const item of SITE_COPY_CATALOG) {
    values.add(resolveCopy(item.key, overrides, rules));
  }
  return values;
}

const MODE_KEYS = {
  auto: "discover.tab.auto",
  swipe: "discover.tab.swipe",
  drops: "discover.tab.drops",
  rate: "discover.tab.rate",
  random: "nav.randomMatch",
} as const satisfies Record<string, SiteCopyKey>;

export function modeLabel(mode: string, t: CopyFn = defaultCopy) {
  if (Object.prototype.hasOwnProperty.call(MODE_KEYS, mode)) return t(MODE_KEYS[mode as keyof typeof MODE_KEYS]);
  return mode;
}

export function genderLabel(gender: string | null | undefined, t: CopyFn = defaultCopy) {
  if (gender === "man") return t("onboarding.man");
  if (gender === "woman") return t("onboarding.woman");
  return gender ?? "";
}
