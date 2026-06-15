@echo off
cd /d "%~dp0"
if not exist "server\dist\index.js" goto setup
if not exist "web\dist\index.html" goto setup
goto run
:setup
echo ==========================================================
echo   Tryb DEMO (dane w pamieci, bez bazy natywnej)
echo   Dziala na kazdej wersji Node.js. Pierwsze uruchomienie...
echo ==========================================================
call npm run demo:setup
if errorlevel 1 ( echo. & echo BLAD instalacji - sprawdz node -v & pause & exit /b 1 )
:run
echo Uruchamiam UEW plan (DEMO) na http://localhost:4000 ...
timeout /t 2 >nul
start "" http://localhost:4000
call npm run demo
pause
