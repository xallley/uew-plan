@echo off
cd /d "%~dp0"
echo ==========================================================
echo   UEW plan - instalacja (jednorazowo)
echo   Wymagany Node.js 20+  (https://nodejs.org)
echo ==========================================================
echo.
call npm run setup
echo.
if errorlevel 1 (echo BLAD instalacji - sprawdz node -v) else (echo Gotowe. Uruchom start.bat, potem http://localhost:4000)
pause
