#!/bin/bash

# Agent Compete - Quick launcher
# Usage: ./compete.sh [task]

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT=3000

# Check if server is already running
if lsof -i :$PORT > /dev/null 2>&1; then
    echo "✓ Server already running on port $PORT"
else
    echo "Starting Agent Compete server..."
    cd "$SCRIPT_DIR"
    npm run dev > /dev/null 2>&1 &

    # Wait for server to start
    echo -n "Waiting for server"
    for i in {1..30}; do
        if curl -s http://localhost:$PORT > /dev/null 2>&1; then
            echo " ✓"
            break
        fi
        echo -n "."
        sleep 0.5
    done
fi

# Open browser
URL="http://localhost:$PORT"
if [[ -n "$1" ]]; then
    # URL encode the task
    TASK=$(echo "$1" | jq -sRr @uri)
    URL="$URL?task=$TASK"
fi

echo "Opening $URL"

# Open in default browser (macOS)
if command -v open > /dev/null; then
    open "$URL"
# Linux
elif command -v xdg-open > /dev/null; then
    xdg-open "$URL"
# Windows (WSL)
elif command -v wslview > /dev/null; then
    wslview "$URL"
else
    echo "Please open: $URL"
fi
