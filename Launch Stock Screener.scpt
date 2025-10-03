#!/usr/bin/osascript

# Stock Screening Tool - macOS App Launcher
# This creates a simple app you can double-click

tell application "Terminal"
    activate
    do script "cd '/Users/mac/Dropbox/StockTool/stock-screening-tool' && npm start"
end tell

delay 3

tell application "Safari"
    activate
    open location "http://localhost:8200"
end tell