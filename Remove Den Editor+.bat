@echo off
rem Removes Den Editor+: the copy, its saved login and its shortcuts.
rem The official AJ Classic app is not changed.
set "AJ=%LOCALAPPDATA%\Programs\aj-classic\AJ Classic.exe"
choice /m "Remove Den Editor+ from this PC"
if errorlevel 2 exit /b 0
if not exist "%AJ%" (
  echo The official AJ Classic app is missing, so this cannot run.
  echo Delete "%LOCALAPPDATA%\Programs\Animal Jam Classic - Den Editor+" by hand.
  pause
  exit /b 1
)
set ELECTRON_RUN_AS_NODE=1
"%AJ%" "%~dp0builder\build.js" --remove
pause
