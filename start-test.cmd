@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js ist nicht installiert oder nicht im PATH verfuegbar.
  pause
  exit /b 1
)
echo Schulplan-Testserver startet. Dieses Fenster offen lassen.
echo Am Computer: http://localhost:4173/
echo Auf dem iPad: http://IP-DIESES-COMPUTERS:4173/ im selben Netzwerk.
echo Keine persoenlichen Planbilder in den dist-Ordner kopieren.
start "" "http://localhost:4173/"
node scripts/test-server.cjs
pause
