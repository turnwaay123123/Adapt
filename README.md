# Adapt

Accessible nutrition tracking, sourced movement options, and a warm AI coach for a student project.

## Start

`npm start`

Open http://127.0.0.1:8765. Requires Node.js 22.9+; no packages to install. Double-clicking Start Adapt.cmd also works.

Fill MindDo settings in the ignored .env file locally. The server uses getKey() and gpt-5.6-luna. Never put credentials in chat, HTML, or Git.

Nutrition can be logged from package labels or USDA search. Browser data stays on this computer. Sample items are fictional and clearly labeled. The AI only runs after a question is submitted with consent.

Garmin personal sync is implemented but needs a locally configured Garmin personal API key and real-watch verification. It is not connected by default and never invents measurements.

See [BRIEF.md](BRIEF.md) for the project brief and [NOTES.md](NOTES.md) for setup, verification, limitations, and the short video path. Person A and B are fictional practice examples, not real interviews.

## Checks

`npm test`

Version 1 uses server-v1.cjs. The earlier prototype is preserved in the other files; it is not the active app.

## Deploy on Vercel

Import this GitHub repository with the Other preset. vercel.json selects Node.js 22, the node build.cjs build command, and public as the output directory. Vercel creates the routes in api/ as server functions; npm start is only for local development.

Set KEYGEN_URL, KEYGEN_TOKEN, and USDA_API_KEY as server-side Production/Preview environment variables, then redeploy. Never prefix them with NEXT_PUBLIC_ or copy .env into public/. The build copies only index.html, app.js, styles.css, and storage.js.

Garmin personal keys must stay local: hosted /api/garmin/sync returns a setup message until individual user authorization is implemented. The public site must never expose the owner's watch readings.

Run node verify-vercel.cjs to test the deployed route adapters and public build boundaries with mocked services.
