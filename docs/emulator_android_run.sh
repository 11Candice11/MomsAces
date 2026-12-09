#!/bin/bash

# Mom's Aces - Android Emulator Run Script
# This script starts the emulator and runs the app with Metro bundler

set -e  # Exit on error

PROJECT_DIR="/Users/candiceyeatman/PrivateGit/MomsAces"
EMULATOR_NAME="Pixel_8"
PACKAGE_NAME="com.candice.momspace"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}=== Mom's Aces Android Emulator Run ===${NC}\n"

# Step 1: Kill any existing Metro/Expo processes
echo -e "${YELLOW}Step 1: Cleaning up old processes...${NC}"
pkill -9 -f "expo" 2>/dev/null || true
pkill -9 -f "metro" 2>/dev/null || true
sleep 1

# Step 2: Check if emulator is running
echo -e "\n${YELLOW}Step 2: Checking emulator status...${NC}"
EMULATOR_RUNNING=$(adb devices | grep "emulator.*device" | wc -l | xargs)

if [ "$EMULATOR_RUNNING" -eq "0" ]; then
    echo "Emulator not running. Starting $EMULATOR_NAME..."
    
    # Start emulator in background
    nohup emulator -avd "$EMULATOR_NAME" > /tmp/emulator.log 2>&1 &
    EMULATOR_PID=$!
    echo "Emulator started with PID: $EMULATOR_PID"
    
    # Wait for emulator to boot
    echo "Waiting for emulator to boot (this may take 30-60 seconds)..."
    for i in {1..60}; do
        if adb devices | grep -q "emulator.*device"; then
            if adb shell getprop sys.boot_completed 2>/dev/null | grep -q 1; then
                echo -e "${GREEN}✓ Emulator ready!${NC}"
                break
            fi
        fi
        sleep 2
        echo -n "."
    done
    echo ""
else
    echo -e "${GREEN}✓ Emulator already running${NC}"
fi

# Verify emulator is accessible
adb devices
sleep 2

# Step 3: Check if app is installed
echo -e "\n${YELLOW}Step 3: Checking app installation...${NC}"
APP_INSTALLED=$(adb shell pm list packages | grep "$PACKAGE_NAME" | wc -l | xargs)

if [ "$APP_INSTALLED" -eq "0" ]; then
    echo "App not installed. Building and installing..."
    cd "$PROJECT_DIR"
    npx expo run:android
else
    echo -e "${GREEN}✓ App already installed${NC}"
fi

# Step 4: Start Metro bundler
echo -e "\n${YELLOW}Step 4: Starting Metro bundler...${NC}"
cd "$PROJECT_DIR"

# Start Metro in background
npx expo start --dev-client --clear > /tmp/metro-latest.log 2>&1 &
METRO_PID=$!
echo "Metro started with PID: $METRO_PID"

# Wait for Metro to be ready
echo "Waiting for Metro bundler to start..."
for i in {1..30}; do
    if curl -s http://localhost:8081/status 2>/dev/null | grep -q "running"; then
        echo -e "${GREEN}✓ Metro bundler ready!${NC}"
        break
    fi
    sleep 1
    echo -n "."
done
echo ""

# Step 5: Launch the app
echo -e "\n${YELLOW}Step 5: Launching Mom's Aces...${NC}"
adb shell am start -n "$PACKAGE_NAME/.MainActivity"
sleep 2

echo -e "\n${GREEN}=== Setup Complete ===${NC}"
echo -e "\nThe app should now be running on your emulator."
echo -e "\nUseful commands:"
echo -e "  • View Metro logs: ${YELLOW}tail -f /tmp/metro-latest.log${NC}"
echo -e "  • View emulator logs: ${YELLOW}tail -f /tmp/emulator.log${NC}"
echo -e "  • Restart app: ${YELLOW}adb shell am start -n $PACKAGE_NAME/.MainActivity${NC}"
echo -e "  • Stop app: ${YELLOW}adb shell am force-stop $PACKAGE_NAME${NC}"
echo -e "  • Kill Metro: ${YELLOW}pkill -9 -f expo${NC}"
echo -e "  • View device logs: ${YELLOW}adb logcat | grep -i 'ReactNativeJS\\|expo\\|momspace'${NC}"
echo -e "\nPress Ctrl+C to stop watching logs (Metro will keep running in background)\n"

# Follow Metro logs
tail -f /tmp/metro-latest.log
