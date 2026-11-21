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
