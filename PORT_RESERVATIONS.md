# Stock Screening Tool

## 🚀 **Easy Startup Options**

### **Option 1: Double-Click Script** ⭐ EASIEST
1. Double-click: `quick-start.sh`
2. Terminal opens and starts server
3. Browser opens automatically to http://localhost:8200

### **Option 2: macOS App** ⭐ MAC USERS
1. Double-click: `Launch Stock Screener.scpt`
2. Opens Terminal + Safari automatically
3. Everything starts hands-free

### **Option 3: Manual Terminal**
```bash
cd /Users/mac/Dropbox/StockTool/stock-screening-tool
npm start
```
Then open browser to: http://localhost:8200

## 💡 **How It Works**

1. **Start Once**: Use any method above to start server
2. **Keep Running**: Leave terminal open in background  
3. **Access Anytime**: Open http://localhost:8200 in any browser tab
4. **Stop Server**: Press Ctrl+C in terminal when done

## 🌐 **Access URLs**
- **Local**: http://localhost:8200
- **Network**: http://192.168.68.90:8200 (from other devices)

## ❓ **Still Need Terminal?**
**Yes, but minimal!** You need to:
- ✅ Start server once (using easy scripts above)
- ✅ Leave it running in background
- ❌ No need to restart for each use
- ❌ No need to run commands repeatedly

The server stays running until you stop it, so you can bookmark http://localhost:8200 and use it like any website!

### Port Allocation:
- **8200**: Main development server (default)
- **8201**: Alternative development server 1  
- **8202**: Alternative development server 2
- **8203**: Testing/staging server
- **8204**: API mock server (future use)
- **8205**: WebSocket server (future use)
- **8206-8210**: Reserved for additional services

### Available Scripts:

```bash
# Start main development server on port 8200
npm start
npm run dev

# Start on alternative ports
npm run serve:8201
npm run serve:8202
npm run serve:test    # Port 8203

# Production build
npm run build

# Run tests
npm test
```

### Accessing the Application:
- Main: http://localhost:8200
- Alt 1: http://localhost:8201
- Alt 2: http://localhost:8202
- Test: http://localhost:8203

### Project Conflicts Avoided:
- Ports 8100-8110 are reserved by other project
- This project uses 8200-8210 block
- No port conflicts between workspaces

## Features
- Real-time stock screening with TradingView-compatible data
- Advanced filtering (price, volume, market cap, P/E ratio, sectors)
- Responsive design with professional UI
- Mock data service (easily configurable for real APIs)