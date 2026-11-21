@echo off
cd /d "%~dp0"
echo Starting Adapt. Open http://127.0.0.1:8765 in your browser.
echo Keep this window open while using the app. Press Ctrl+C to stop.
node --env-file-if-exists=.env server-v1.cjs
pause
