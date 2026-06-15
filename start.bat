@echo off
cd /d "%~dp0"
if not exist "server\dist\index.js" goto setup
if not exist "web\dist\index.html" goto setup
goto run
:setup
echo ==========================================================
echo   Pierwsze uruchomienie: instalacja i budowanie.
echo   Moze potrwac kilka minut. Wymagany Node.js 20+.
echo ==========================================================
call npm run setup
if errorlevel 1 (
  echo.
  echo BLAD podczas instalacji. Sprawdz, czy masz Node.js 20+ ^(node -v^).
  pause
  exit /b 1
)
:run
echo Uruchamiam UEW plan na http://localhost:4000 ...
timeout /t 2 >nul
start "" http://localhost:4000
call npm run start
pause
