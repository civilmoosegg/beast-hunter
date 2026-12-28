@echo off
rem Double-click to play. Keep this window open while playing.
cd /d "%~dp0"
node serve.js --open
pause
