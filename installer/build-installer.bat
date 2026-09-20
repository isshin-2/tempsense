@echo off
setlocal enabledelayedexpansion

echo ======================================================================
echo        TEMPSENSE Cold Chain Monitoring - Build Installer (.exe)
echo        Maxworth Techserv Pvt Ltd
echo ======================================================================
echo.

set "SCRIPT_DIR=%~dp0"
set "ROOT_DIR=%SCRIPT_DIR%.."
set "STAGE_DIR=%SCRIPT_DIR%release_stage"
set "ISCC_PATH=%SCRIPT_DIR%inno-bin\ISCC.exe"

if not exist "!ISCC_PATH!" (
    echo [ERROR] Inno Setup Compiler not found at: !ISCC_PATH!
    pause
    exit /b 1
)

:: Step 1: Compile Frontend Production Build
echo [1/5] Building React Frontend Production Bundle...
cd /d "!ROOT_DIR!\frontend"
call npm run build
if %errorlevel% neq 0 (
    echo [ERROR] Frontend build failed!
    pause
    exit /b %errorlevel%
)

:: Step 2: Clean and Recreate Staging Directory
echo [2/5] Preparing Release Staging Directory...
if exist "!STAGE_DIR!" (
    rmdir /s /q "!STAGE_DIR!"
)
mkdir "!STAGE_DIR!"
mkdir "!STAGE_DIR!\backend"
mkdir "!STAGE_DIR!\frontend"
mkdir "!STAGE_DIR!\frontend\dist"

:: Step 3: Copy Files to Staging
echo [3/5] Staging Application Files...
:: Copy compiled frontend
xcopy /E /I /Q /Y "!ROOT_DIR!\frontend\dist\*" "!STAGE_DIR!\frontend\dist\"

:: Copy backend files (excluding test screenshots, logs, and sensitive .env)
xcopy /E /I /Q /Y "!ROOT_DIR!\backend\*" "!STAGE_DIR!\backend\"
if exist "!STAGE_DIR!\backend\.env" del /f /q "!STAGE_DIR!\backend\.env"
if exist "!STAGE_DIR!\backend\*.log" del /f /q "!STAGE_DIR!\backend\*.log"
if exist "!STAGE_DIR!\backend\test-screenshots" (
    rmdir /s /q "!STAGE_DIR!\backend\test-screenshots"
)
if exist "!STAGE_DIR!\backend\coverage" (
    rmdir /s /q "!STAGE_DIR!\backend\coverage"
)

:: Copy runtime scripts and icons
copy /Y "!SCRIPT_DIR!\start-service.vbs" "!STAGE_DIR!\start-service.vbs" >nul
copy /Y "!SCRIPT_DIR!\start-background.ps1" "!STAGE_DIR!\start-background.ps1" >nul
copy /Y "!SCRIPT_DIR!\stop-service.bat" "!STAGE_DIR!\stop-service.bat" >nul
copy /Y "!SCRIPT_DIR!\open-firewall.bat" "!STAGE_DIR!\open-firewall.bat" >nul
copy /Y "!SCRIPT_DIR!\close-firewall.bat" "!STAGE_DIR!\close-firewall.bat" >nul
if exist "!SCRIPT_DIR!\app.ico" (
    copy /Y "!SCRIPT_DIR!\app.ico" "!STAGE_DIR!\app.ico" >nul
)

:: Step 4: Verify Staged Backend Modules
echo [4/5] Verifying Node modules in stage...
if not exist "!STAGE_DIR!\backend\node_modules" (
    echo Installing backend production dependencies in stage...
    cd /d "!STAGE_DIR!\backend"
    call npm install --omit=dev
)

:: Step 5: Compile Inno Setup Script
echo [5/5] Compiling TEMPSENSE_Setup_v1.0.0.exe with Inno Setup...
cd /d "!SCRIPT_DIR!"
if not exist "!SCRIPT_DIR!Output" mkdir "!SCRIPT_DIR!Output"
"!ISCC_PATH!" "!SCRIPT_DIR!tempsense.iss"
if %errorlevel% neq 0 (
    echo [ERROR] Inno Setup compilation failed!
    pause
    exit /b %errorlevel%
)

echo.
echo ======================================================================
echo   SUCCESS! Installer created at:
echo   !SCRIPT_DIR!Output\TEMPSENSE_Setup_v1.0.0.exe
echo ======================================================================
echo.
