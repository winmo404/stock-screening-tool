# Stock Screening Tool

## Overview
The Stock Screening Tool is a web application that allows users to screen stocks based on various criteria using live data from TradingView. The application provides a user-friendly interface to filter stocks and view detailed information about each stock.

## Features
- Live stock data retrieval from TradingView API
- Customizable screening filters (e.g., price range, market cap)
- Display of stock information in a user-friendly format
- Responsive design for optimal viewing on different devices

## Project Structure
```
stock-screening-tool
├── src
│   ├── app.ts                # Entry point of the application
│   ├── components            # React components
│   │   ├── StockList.tsx     # Component to display list of stocks
│   │   ├── ScreeningFilters.tsx # Component for screening filters
│   │   └── StockCard.tsx     # Component to display individual stock info
│   ├── services              # Services for API interaction
│   │   ├── tradingViewAPI.ts # Functions to fetch data from TradingView
│   │   └── dataProcessor.ts   # Functions to process API data
│   ├── types                 # Type definitions
│   │   ├── stock.ts          # Stock data structure
│   │   └── api.ts            # API response types
│   ├── utils                 # Utility functions
│   │   └── helpers.ts        # Common helper functions
│   └── styles                # CSS styles
│       └── main.css          # Main stylesheet
├── public
│   └── index.html            # Main HTML file
├── package.json              # NPM configuration
├── tsconfig.json             # TypeScript configuration
└── README.md                 # Project documentation
```

## Installation
1. Clone the repository:
   ```
   git clone <repository-url>
   ```
2. Navigate to the project directory:
   ```
   cd stock-screening-tool
   ```
3. Install the dependencies:
   ```
   npm install
   ```

## Usage
1. Start the development server:
   ```
   npm start
   ```
2. Open your browser and navigate to `http://localhost:3000` to view the application.

## Contributing
Contributions are welcome! Please open an issue or submit a pull request for any enhancements or bug fixes.

## License
This project is licensed under the MIT License. See the LICENSE file for details.