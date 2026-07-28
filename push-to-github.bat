@echo off
REM ============================================================
REM  Push netsammy-ads to GitHub as its OWN standalone repo
REM  Repo must already exist: https://github.com/netsammy/netsammy-ads
REM  Requires Git installed and signed in AS THE "netsammy" ACCOUNT.
REM ============================================================
cd /d "%~dp0"

echo.
echo === Pushing netsammy-ads to GitHub ===
echo Folder: %CD%
echo.

where git >nul 2>&1
if not %errorlevel%==0 (
    echo [!] Git is not installed or not on PATH.
    echo     Install it from https://git-scm.com/download/win  then run this again.
    pause
    exit /b 1
)

REM --- Force a CLEAN, STANDALONE repo in THIS folder only ---
REM (Prevents git from using a parent folder's .git and sweeping in
REM  thousands of unrelated files.)
if exist ".git" rmdir /s /q ".git"
git init
git config user.name "Abdus Sami"
git config user.email "netsamabdus@gmail.com"

git add .
git commit -m "Initial commit: Netsammy House Ad Network (feed + web & MAUI clients + demo)"
git branch -M main
git remote add origin https://github.com/netsammy/netsammy-ads.git

echo.
echo Files staged for THIS repo only:
git ls-files
echo.
echo Pushing... (sign in AS the "netsammy" GitHub account if prompted)
git push -u origin main

echo.
echo If it succeeded, your files are at:
echo   https://github.com/netsammy/netsammy-ads
echo Next: Settings - Pages - Deploy from branch - main / root.
echo Feed will be live at:
echo   https://netsammy.github.io/netsammy-ads/campaigns.json
pause
