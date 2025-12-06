@echo off
echo ========================================
echo Starting Expo Go Server
echo ========================================
echo.
echo Please follow these steps:
echo 1. Wait for QR code to appear
echo 2. Open Expo Go app on your phone
echo 3. Scan the QR code
echo.
echo Browser will also open automatically
echo.
cd /d "C:\Users\user\Desktop\Project - Final - ChandZaib\Secure_Gallery"
call npx expo start --clear
pause
