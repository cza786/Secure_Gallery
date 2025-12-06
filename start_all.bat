@echo off
echo Starting Secure Gallery Integrated App...

:: Install Python Dependencies
echo Installing Python dependencies...
pip install -r requirements.txt

:: Start Backend in a new window
start "Secure Gallery Backend" cmd /k "python main.py"

:: Wait a moment for backend to initialize
timeout /t 5

:: Start Expo Frontend in a new window
echo Starting Expo...
start "Secure Gallery Frontend" cmd /k "npx expo start --go"

echo App started! Check the new windows.
pause
