@echo off
echo.
echo ========================================
echo   Real-Time Collaborative IDE Setup
echo ========================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Node.js is not installed!
    echo Please install Node.js from https://nodejs.org
    pause
    exit /b 1
)

echo [1/6] Checking Node.js version...
node --version
echo.

echo [2/6] Installing server dependencies...
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Failed to install server dependencies
    pause
    exit /b 1
)
echo.

echo [3/6] Installing client dependencies...
cd client
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Failed to install client dependencies
    pause
    exit /b 1
)
cd ..
echo.

echo [4/6] Checking environment file...
if not exist .env (
    if exist .env.example (
        copy .env.example .env
        echo Created .env file from template
        echo IMPORTANT: Edit .env file with your credentials before running!
    ) else (
        echo WARNING: No .env.example file found
    )
) else (
    echo .env file already exists
)
echo.

echo [5/6] Setup complete!
echo.
echo ========================================
echo   Next Steps:
echo ========================================
echo.
echo 1. Edit .env file with your credentials:
echo    - MongoDB Atlas URI
echo    - JWT secrets
echo    - OpenAI API key (optional)
echo.
echo 2. Start the development servers:
echo    npm run dev
echo.
echo 3. Open your browser:
echo    http://localhost:3000
echo.
echo ========================================
echo.

pause
