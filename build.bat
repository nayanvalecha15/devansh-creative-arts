@echo off
rem Rebuilds the Devansh Creative Arts website into the dist folder after you edit anything in content\ or src\r
cd /d "%~dp0"
node build.mjs
pause
