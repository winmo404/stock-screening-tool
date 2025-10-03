#!/bin/bash

# Stock Screening Tool - Easy Startup
# Run this from terminal: ./quick-start.sh

echo "🚀 Starting Stock Screening Tool..."
echo "📍 Server will start on http://localhost:8200"
echo "🌐 Browser will open automatically"
echo "🛑 Press Ctrl+C to stop the server"
echo ""

# Change to script directory
cd "$(dirname "$0")"

# Wait a moment then open browser in background
(sleep 3 && open http://localhost:8200) &

# Start server with auto-open
npm run start:open