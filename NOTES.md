# Adapt Version 1

## Run
Run `npm start`, then open http://127.0.0.1:8765. Node.js 22.9+; no packages to install. Stop the running server before starting another copy. `Start Adapt.cmd` does the same thing.

Saves on this computer only for now

## AI and private settings
The AI key comes only from `getKey()` in `minddo-key.cjs`. MindDo settings stay in ignored `.env`. The verified model is **gpt-5.6-luna**. `ai-coach.cjs` sends the AI instructions from BRIEF.md with every question. AI runs only when the user sends a question; Thinking… and a disabled button prevent double submits. New chat cancels the current request. The key is cached until expiry; an invalid key gets one refresh/retry. MindDo error.message is shown; error.fix is logged on the server. Keys and tokens are never sent to the page or printed.

## Done and how to check
- Nutrition: Nutrition → Log food → enter package nutrients and servings → Save. Totals update; reload to check persistence. USDA search uses the existing USDA_API_KEY. Unknown nutrients cannot be silently logged as zero. Fictional starter meals are clearly marked and excluded from AI context.
- AI coach: real Luna calls tested with synthetic meal, child dieting, and exercise-pain questions. Open AI coach, consent, type a question, and Send. Optional preference/food sharing is off by default. Chat stays in page memory. No guarantee of perfect medical correctness.
- Safety: sourced movement options, ingredient/allergen notes, no calorie targets or body shaming, explicit sharing consent, no invented watch readings. Source: https://www.nhs.uk/live-well/exercise/sitting-exercises/ . NHS guidance does not mean these options fit every disability or child.
- Movement: choose My needs → Movement → View instructions → save an option or log a completed attempt. Preferences and choices survive reload.
- Saving: all active localStorage access is in storage.js. Earlier Adapt meals are imported without modifying the old journal. Export and clear controls are available. Storage failures warn rather than claiming a successful save. Browser storage is unencrypted; use a private device.

## Verification
`npm test` passed: storage save/reload, legacy import, corrupt-storage protection, AI consent/instructions, hidden keys, missing food nutrients, private routes, and cross-origin rejection. Live AI tests passed through MindDo with gpt-5.6-luna, including a request through the running local server. Live USDA search returned 15 results. The local home page returned HTTP 200. An in-app preview was requested; browser interaction remains unverified. Browser visual/click testing was blocked when Computer Use could not verify Chrome's current URL; no visual QA pass is claimed. Assistive-technology testing remain pending.

## Short video path
1. Show the clearly labeled sample journal, then log a fictional package label and reload.
2. Select no-grip needs; save an NHS movement option.
3. Ask the coach about a no-chop meal with consent; show Thinking… and its answer.

## Maybe Later
- Categorize muscle groups for different exercise.
- Have a retention mechanic like a daily streak to keep users coming back to your website.
- Have prefilled prompts that the users can select when talking to the AI.

## Next
Test with real consenting users and replace fictional interview examples with actual findings. Review with a qualified health professional before use as health guidance. Check keyboard, screen-reader, and mobile use. A multi-user database and production privacy/security design come later. Competition dates in BRIEF.md are user-provided, not independently verified.

The active app uses index.html, app.js, styles.css, storage.js, and server-v1.cjs. Earlier prototype files are preserved but are not served by Version 1.

## Vercel deployment repair — December 4, 2026
- Each active API route now has a Vercel Node.js function in api/: chat, status, library, food search/detail/barcode, and movement routines. Shared request handling lives in api-handler.cjs.
- vercel.json runs node build.cjs and publishes only the four browser assets in public/. BRIEF.md is included privately in function bundles for AI instructions. Neither .env nor server source is a static download.
- Production uses the existing sensitive KEYGEN_URL and KEYGEN_TOKEN settings and gets the AI key only through getKey(). USDA_API_KEY was copied into a sensitive server-side Vercel setting.
- Method, origin, content-type, request-size and best-effort per-instance request limits are enforced. Configure Vercel Firewall limits for broader public use; in-memory limits are not a distributed quota.
- Verification: Version 1 checks and all seven Vercel function tests passed; production testing passed after deployment. GitHub reports the repository is already public. Its history passed the credential scan.

### Verified production results
At https://adapt-virid.vercel.app, the deployed API fix (075f0fa) returned HTTP 200 for status, library, a real gpt-5.6-luna coach answer, USDA search (15 results), and food detail. Requests for .env, minddo-key.cjs, ai-coach.cjs, and BRIEF.md returned 404. The repository is publicly accessible at https://github.com/turnwaay123123/Adapt . No private keys were included in Git or public assets.


## Home, profile and calendar
First visit opens an on-device profile. Age, weight, nickname and goals are optional. Profile sharing with the AI coach is opt-in and excludes the nickname. Home offers a daily quote and a check-in for seated, no-chop and five-minute options. Save a changed recipe or movement with Use this again. Enter package-label totals for one prepared recipe once to scale saved nutrition by the portion logged. Meals without label totals can still be recorded on the calendar. Calendar counts distinct local dates and excludes sample meals. Profile and journal persist on this browser and device.

The header Text size slider changes the entire app from 100% to 200% and saves the setting in this browser. An existing larger-text preference opens at 125%. Visitors without a profile can create one from the welcome popup or choose Maybe later.

Movement includes 17 source-linked exercises. The + AI routine button sends only position, grip and focus choices with consent. The server checks each returned exercise against the matching library. Saved routines open on the Movement page and each exercise can be logged on Calendar.

## Usability check with intended users
With a teacher or parent nearby, invite one or two willing participants to use a fresh browser session. Personal details are optional. Read this task without pointing out buttons: “Find a meal you could make today, change one difficult step, save it, and log half a serving.” Let the participant stop whenever they want.
For each participant, use a nickname. Record where they paused, what they expected, whether they finished independently, and their own words with permission. Choose the obstacle that prevented completion or affected both people. Record the change and repeat the same task in a fresh session. Compare completion and pauses before and after. Participant observations and the resulting retest are pending.

Optional browser regression check: with Playwright available to Node, run node verify-experience.cjs. ADAPT_BROWSER_PATH can point to an installed Chromium browser. This test uses an isolated browser with intercepted network requests, exercises all seven pages, and checks keyboard focus, accessible names and status updates at 200% text size.
