@echo off
setlocal

echo ========================================================
echo  Starting RefactorMind AI Development Server
echo ========================================================

:: Check if npm is available in PATH; if not, look in common install locations
where npm >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    if exist "C:\Program Files\nodejs\npm.cmd" (
        set "PATH=C:\Program Files\nodejs;%PATH%"
    ) else if exist "%LOCALAPPDATA%\Programs\nodejs\npm.cmd" (
        set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
    )
)

:: Also ensure Python and Git are reachable if in standard locations
where python >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    if exist "%LOCALAPPDATA%\Programs\Python\Python313\python.exe" (
        set "PATH=%LOCALAPPDATA%\Programs\Python\Python313;%LOCALAPPDATA%\Programs\Python\Python313\Scripts;%PATH%"
    )
)

where git >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    if exist "C:\Program Files\Git\cmd\git.exe" (
        set "PATH=C:\Program Files\Git\cmd;%PATH%"
    )
)

:: Validate npm
where npm >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] 'npm' was not found in PATH or standard Node.js directories.
    echo Please ensure Node.js is installed and restart your terminal.
    pause
    exit /b 1
)

cd /d "%~dp0frontend"

:: Check if node_modules exists, if not install
if not exist "node_modules\" (
    echo [INFO] Installing frontend dependencies...
    call npm install
)

echo [INFO] Launching Vite dev server...
call npm run dev

