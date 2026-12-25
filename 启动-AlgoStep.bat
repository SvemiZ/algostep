@echo off
chcp 65001 >nul
cd /d "%~dp0"
set ELECTRON_RUN_AS_NODE=
if not exist "dist\index.html" (
    call npm run build
)
if not exist "dist-electron\main.cjs" (
    call npm run build
)
start "" "%~dp0node_modules\electron\dist\electron.exe" "%~dp0."
