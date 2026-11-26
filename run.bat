@echo off
setlocal

echo ========================================================
echo  Starting RefactorMind AI (Backend + Frontend)
echo ========================================================

:: Ensure Node.js, Python, and Git are reachable in PATH
where npm >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    if exist "C:\Program Files\nodejs\npm.cmd" (
        set "PATH=C:\Program Files\nodejs;%PATH%"
    ) else if exist "%LOCALAPPDATA%\Programs\nodejs\npm.cmd" (
        set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
    )
)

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

where npm >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] 'npm' was not found in PATH or standard Node.js directories.
    pause
    exit /b 1
)

:: Start FastAPI Backend in a separate window
echo [INFO] Launching FastAPI backend on http://127.0.0.1:8000 ...
if exist "%~dp0.venv\Scripts\python.exe" (
    start "RefactorMind Backend (8000)" cmd /k "cd /d %~dp0 && .venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000"
) else (
    start "RefactorMind Backend (8000)" cmd /k "cd /d %~dp0 && python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000"
)

cd /d "%~dp0frontend"
if not exist "node_modules\" (
    echo [INFO] Installing frontend dependencies...
    call npm install
)

echo [INFO] Launching Vite dev server on http://localhost:5173 ...
call npm run dev
