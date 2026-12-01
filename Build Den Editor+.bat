@echo off
rem Builds "Animal Jam Classic - Den Editor+", a separate copy of your official
rem AJ Classic app with the den editor added. The official app is not changed.
set "AJ=%LOCALAPPDATA%\Programs\aj-classic\AJ Classic.exe"
if not exist "%AJ%" (
  echo Could not find the official AJ Classic app.
  echo Install it from https://classic.animaljam.com and run this again.
  pause
  exit /b 1
)
set ELECTRON_RUN_AS_NODE=1
"%AJ%" "%~dp0builder\build.js"
pause
