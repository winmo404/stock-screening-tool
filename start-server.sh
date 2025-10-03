#!/bin/bash

# Stock Screening Tool Startup Script
# This script starts the development server on port 8200
# After running this, you can access the app at http://localhost:8200

echo "🚀 Starting Stock Screening Tool..."
echo "📍 Server will be available at: http://localhost:8200"
echo "💡 Just open your browser to http://localhost:8200 to access the app"
echo "🛑 Press Ctrl+C to stop the server"
echo ""

cd "$(dirname "$0")"
npm start