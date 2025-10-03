import axios from 'axios';
import { TradingViewQuote, TradingViewSymbolData, StockDataResponse, WebSocketMessage } from '../types/api';
import { Stock } from '../types/stock';
import breakoutAnalyzer, { StockWithBreakout, BreakoutAnalysis } from './breakoutAnalyzer';

// Live data integration with multiple API sources
const USE_LIVE_DATA = true;

// Alpha Vantage API (Primary source)
const ALPHA_VANTAGE_API_KEY = 'PIFYTB27C5FX2GOX';
const ALPHA_VANTAGE_BASE_URL = 'https://www.alphavantage.co/query';

// TradingView Scanner API endpoints (Secondary)
const TRADINGVIEW_SCANNER_URL = 'https://scanner.tradingview.com/america/scan';
const YAHOO_FINANCE_URL = 'https://query1.finance.yahoo.com/v8/finance/chart';

// Popular stock symbols for demo
const POPULAR_SYMBOLS = [
  'AAPL', 'GOOGL', 'MSFT', 'TSLA', 'AMZN', 'META', 'NVDA', 'NFLX', 
  'ORCL', 'CRM', 'ADBE', 'INTC', 'AMD', 'PYPL', 'UBER', 'SPOT'
];

// TradingView scanner columns for comprehensive stock data
const SCANNER_COLUMNS = [
  'name', 'close', 'change', 'change_abs', 'volume', 
  'market_cap_basic', 'price_earnings_ttm', 'high', 'low',
  'sector', 'industry', 'description'
];

// Mock data generator
const generateMockStockData = (symbol: string): Stock => {
  const basePrice = 50 + Math.random() * 400;
  const change = (Math.random() - 0.5) * 20;
  const changePercent = (change / basePrice) * 100;
  
  return {
    symbol,
    name: `${symbol} Inc.`,
    price: Number(basePrice.toFixed(2)),
    change: Number(change.toFixed(2)),
    changePercent: Number(changePercent.toFixed(2)),
    volume: Math.floor(Math.random() * 10000000) + 1000000,
    marketCap: Math.floor(Math.random() * 1000000000000) + 10000000000,
    peRatio: Math.random() * 50 + 10,
    eps: Math.random() * 10 + 1,
    dividend: Math.random() * 5,
    sector: ['Technology', 'Healthcare', 'Finance', 'Energy', 'Consumer'][Math.floor(Math.random() * 5)],
    industry: 'Software',
    high: Number((basePrice * (1 + Math.random() * 0.05)).toFixed(2)),
    low: Number((basePrice * (1 - Math.random() * 0.05)).toFixed(2)),
    lastUpdate: new Date()
  };
};

export class TradingViewAPI {
  private wsConnection: WebSocket | null = null;
  private subscribers: Map<string, ((data: Stock) => void)[]> = new Map();
  private updateInterval: NodeJS.Timeout | null = null;
  private isPaused: boolean = false;

  // Main method to get live stock data with multiple fallbacks
  async getStockData(symbols: string[] = POPULAR_SYMBOLS.slice(0, 8)): Promise<Stock[]> {
    console.log('🎯 getStockData called with:', { symbols, USE_LIVE_DATA });
    
    try {
      if (USE_LIVE_DATA) {
        console.log('✅ Using live Alpha Vantage data');
        const alphaVantageData = await this.fetchFromAlphaVantage(symbols);
        return this.addBreakoutAnalysisToStocks(alphaVantageData);
      } else {
        console.log('🔄 Using mock data');
        const mockData = this.generateMockDataForSymbols(symbols);
        return this.addBreakoutAnalysisToStocks(mockData);
      }
    } catch (error) {
      console.error('Error fetching stock data:', error);
      console.log('⚠️ Falling back to mock data due to error');
      const mockData = this.generateMockDataForSymbols(symbols);
      return this.addBreakoutAnalysisToStocks(mockData);
    }
  }

  // Generate mock data for multiple symbols
  private generateMockDataForSymbols(symbols: string[]): Stock[] {
    return symbols.map(symbol => this.generateMockStockData(symbol));
  }

  // Add breakout analysis to stocks
  private addBreakoutAnalysisToStocks(stocks: Stock[]): Stock[] {
    // For now, just return the stocks. The breakout analysis is handled separately
    // in the getLiveStockDataWithBreakouts method
    return stocks;
  }

  // Alpha Vantage API implementation (Primary source)
  private async fetchFromAlphaVantage(symbols: string[]): Promise<Stock[]> {
    console.log('🔍 fetchFromAlphaVantage called with symbols:', symbols);
    console.log('🔍 API Key:', ALPHA_VANTAGE_API_KEY);
    console.log('🔍 Base URL:', ALPHA_VANTAGE_BASE_URL);
    
    const promises = symbols.map(async (symbol) => {
      try {
        const apiUrl = `${ALPHA_VANTAGE_BASE_URL}?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${ALPHA_VANTAGE_API_KEY}`;
        console.log(`🌐 Fetching data for ${symbol} from:`, apiUrl);
        
        const response = await fetch(apiUrl);
        
        if (!response.ok) {
          console.error(`❌ HTTP error for ${symbol}: ${response.status}`);
          throw new Error(`Alpha Vantage API error for ${symbol}: ${response.status}`);
        }
        
        const data = await response.json();
        console.log(`📊 Alpha Vantage response for ${symbol}:`, data);
        
        // Check for API errors or limits
        if (data['Error Message']) {
          console.warn(`❌ Alpha Vantage error for ${symbol}:`, data['Error Message']);
          return this.generateMockStockData(symbol);
        }
        
        if (data['Note']) {
          console.warn(`⚠️ Alpha Vantage rate limit for ${symbol}:`, data['Note']);
          return this.generateMockStockData(symbol);
        }
        
        if (data['Information'] && data['Information'].includes('rate limits')) {
          console.warn(`🚫 Alpha Vantage daily limit exceeded for ${symbol}. Using mock data.`);
          console.info(`💡 The API key is working correctly! You've hit the free tier daily limit (25 calls/day).`);
          console.info(`⏰ Limit resets at midnight UTC. Consider upgrading for unlimited calls.`);
          return this.generateMockStockData(symbol);
        }
        
        return this.parseAlphaVantageData(symbol, data);
        
      } catch (error) {
        console.warn(`Failed to fetch ${symbol} from Alpha Vantage:`, error);
        return this.generateMockStockData(symbol);
      }
    });

    return Promise.all(promises);
  }

  // Parse Alpha Vantage Global Quote response
  private parseAlphaVantageData(symbol: string, data: any): Stock {
    try {
      const quote = data['Global Quote'];
      
      if (!quote || Object.keys(quote).length === 0) {
        console.warn(`No quote data for ${symbol}, using mock data`);
        return this.generateMockStockData(symbol);
      }

      const currentPrice = parseFloat(quote['05. price']);
      const change = parseFloat(quote['09. change']);
      const changePercent = parseFloat(quote['10. change percent'].replace('%', ''));
      const volume = parseInt(quote['06. volume']);
      const high = parseFloat(quote['03. high']);
      const low = parseFloat(quote['04. low']);
      const previousClose = parseFloat(quote['08. previous close']);

      return {
        symbol: symbol.toUpperCase(),
        name: this.getCompanyName(symbol),
        price: parseFloat(currentPrice.toFixed(2)),
        change: parseFloat(change.toFixed(2)),
        changePercent: parseFloat(changePercent.toFixed(2)),
        volume: volume || 0,
        marketCap: this.estimateMarketCap(symbol, currentPrice),
        peRatio: this.estimatePERatio(symbol),
        eps: this.estimateEPS(symbol, currentPrice),
        dividend: this.estimateDividend(symbol),
        sector: this.getSectorForSymbol(symbol),
        industry: this.getIndustryForSymbol(symbol),
        high: high,
        low: low,
        lastUpdate: new Date(quote['07. latest trading day'] + 'T16:00:00.000Z')
      };
    } catch (error) {
      console.error(`Error parsing Alpha Vantage data for ${symbol}:`, error);
      return this.generateMockStockData(symbol);
    }
  }

  // TradingView Scanner API implementation (Secondary source)
  private async fetchFromTradingViewScanner(symbols: string[]): Promise<Stock[]> {
    const payload = {
      "filter": [
        {
          "left": "name", 
          "operation": "in_range",
          "right": symbols.map(s => `NASDAQ:${s}`)
        },
        {
          "left": "type",
          "operation": "equal", 
          "right": "stock"
        }
      ],
      "columns": SCANNER_COLUMNS,
      "sort": {"sortBy": "name", "sortOrder": "asc"},
      "range": [0, symbols.length]
    };

    const response = await fetch(TRADINGVIEW_SCANNER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        'Origin': 'https://www.tradingview.com'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`TradingView API error: ${response.status}`);
    }

    const data = await response.json();
    return this.parseTradingViewScannerData(data, symbols);
  }

  // Parse TradingView Scanner response
  private parseTradingViewScannerData(data: any, requestedSymbols: string[]): Stock[] {
    if (!data || !data.data || !Array.isArray(data.data)) {
      throw new Error('Invalid TradingView scanner response');
    }

    const results: Stock[] = [];
    
    for (const symbol of requestedSymbols) {
      const found = data.data.find((item: any) => 
        item.s && item.s.includes(symbol)
      );
      
      if (found && found.d) {
        const values = found.d;
        results.push({
          symbol: symbol,
          name: this.getCompanyName(symbol),
          price: parseFloat(values[1]) || 0,
          change: parseFloat(values[3]) || 0,
          changePercent: parseFloat(values[2]) || 0,
          volume: parseInt(values[4]) || 0,
          marketCap: parseInt(values[5]) || 0,
          peRatio: parseFloat(values[6]) || 0,
          eps: 0,
          dividend: 0,
          sector: this.getSectorForSymbol(symbol),
          industry: values[10] || 'Technology',
          high: parseFloat(values[7]) || 0,
          low: parseFloat(values[8]) || 0,
          lastUpdate: new Date()
        });
      } else {
        // If symbol not found in TradingView, add mock data
        results.push(this.generateMockStockData(symbol));
      }
    }
    
    return results;
  }

  // Yahoo Finance API implementation (reliable fallback)
  private async fetchFromYahooFinance(symbols: string[]): Promise<Stock[]> {
    const promises = symbols.map(async (symbol) => {
      try {
        const response = await fetch(`${YAHOO_FINANCE_URL}/${symbol}?interval=1d&range=1d`, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
          }
        });
        
        if (!response.ok) {
          throw new Error(`Yahoo Finance error for ${symbol}: ${response.status}`);
        }
        
        const data = await response.json();
        return this.parseYahooFinanceData(symbol, data);
        
      } catch (error) {
        console.warn(`Failed to fetch ${symbol} from Yahoo Finance:`, error);
        return this.generateMockStockData(symbol);
      }
    });

    return Promise.all(promises);
  }

  // Parse Yahoo Finance response
  private parseYahooFinanceData(symbol: string, data: any): Stock {
    try {
      const result = data.chart.result[0];
      const meta = result.meta;
      const quote = result.indicators?.quote?.[0];
      
      const currentPrice = meta.regularMarketPrice || meta.previousClose;
      const previousClose = meta.chartPreviousClose || meta.previousClose;
      const change = currentPrice - previousClose;
      const changePercent = (change / previousClose) * 100;

      return {
        symbol: symbol.toUpperCase(),
        name: this.getCompanyName(symbol),
        price: parseFloat(currentPrice.toFixed(2)),
        change: parseFloat(change.toFixed(2)),
        changePercent: parseFloat(changePercent.toFixed(2)),
        volume: meta.regularMarketVolume || 0,
        marketCap: meta.marketCap || 0,
        peRatio: meta.trailingPE || 0,
        eps: meta.epsTrailingTwelveMonths || 0,
        dividend: meta.dividendYield || 0,
        sector: this.getSectorForSymbol(symbol),
        industry: 'Technology',
        high: meta.regularMarketDayHigh || currentPrice,
        low: meta.regularMarketDayLow || currentPrice,
        lastUpdate: new Date()
      };
    } catch (error) {
      console.error(`Error parsing Yahoo Finance data for ${symbol}:`, error);
      return this.generateMockStockData(symbol);
    }
  }

  // Helper methods for stock information
  private getCompanyName(symbol: string): string {
    const companies: { [key: string]: string } = {
      'AAPL': 'Apple Inc.',
      'GOOGL': 'Alphabet Inc.',
      'MSFT': 'Microsoft Corporation',
      'TSLA': 'Tesla, Inc.',
      'AMZN': 'Amazon.com Inc.',
      'META': 'Meta Platforms Inc.',
      'NVDA': 'NVIDIA Corporation',
      'NFLX': 'Netflix Inc.',
      'ORCL': 'Oracle Corporation',
      'CRM': 'Salesforce Inc.',
      'ADBE': 'Adobe Inc.',
      'INTC': 'Intel Corporation',
      'AMD': 'Advanced Micro Devices Inc.',
      'PYPL': 'PayPal Holdings Inc.',
      'UBER': 'Uber Technologies Inc.',
      'SPOT': 'Spotify Technology S.A.'
    };
    return companies[symbol] || `${symbol} Corporation`;
  }

  private getSectorForSymbol(symbol: string): string {
    const sectors: { [key: string]: string } = {
      'AAPL': 'Technology',
      'GOOGL': 'Technology',
      'MSFT': 'Technology',
      'TSLA': 'Consumer Cyclical',
      'AMZN': 'Consumer Cyclical',
      'META': 'Technology',
      'NVDA': 'Technology',
      'NFLX': 'Communication Services',
      'ORCL': 'Technology',
      'CRM': 'Technology',
      'ADBE': 'Technology',
      'INTC': 'Technology',
      'AMD': 'Technology',
      'PYPL': 'Financial Services',
      'UBER': 'Technology',
      'SPOT': 'Communication Services'
    };
    return sectors[symbol] || 'Technology';
  }

  private getIndustryForSymbol(symbol: string): string {
    const industries: { [key: string]: string } = {
      'AAPL': 'Consumer Electronics',
      'GOOGL': 'Internet Content & Information',
      'MSFT': 'Software—Infrastructure',
      'TSLA': 'Auto Manufacturers',
      'AMZN': 'Internet Retail',
      'META': 'Internet Content & Information',
      'NVDA': 'Semiconductors',
      'NFLX': 'Entertainment',
      'ORCL': 'Software—Infrastructure',
      'CRM': 'Software—Application',
      'ADBE': 'Software—Infrastructure',
      'INTC': 'Semiconductors',
      'AMD': 'Semiconductors',
      'PYPL': 'Credit Services',
      'UBER': 'Software—Application',
      'SPOT': 'Internet Content & Information'
    };
    return industries[symbol] || 'Software';
  }

  // Alpha Vantage doesn't provide market cap, so we estimate it
  private estimateMarketCap(symbol: string, price: number): number {
    const shareEstimates: { [key: string]: number } = {
      'AAPL': 15500000000,  // ~15.5B shares
      'GOOGL': 5500000000,  // ~5.5B shares  
      'MSFT': 7400000000,   // ~7.4B shares
      'TSLA': 3100000000,   // ~3.1B shares
      'AMZN': 5200000000,   // ~5.2B shares
      'META': 2600000000,   // ~2.6B shares
      'NVDA': 2500000000,   // ~2.5B shares
      'NFLX': 440000000,    // ~440M shares
      'ORCL': 2800000000,   // ~2.8B shares
      'CRM': 980000000      // ~980M shares
    };
    
    const shares = shareEstimates[symbol] || 1000000000; // Default 1B shares
    return Math.round(price * shares);
  }

  // Estimate P/E ratio based on typical ranges
  private estimatePERatio(symbol: string): number {
    const peEstimates: { [key: string]: number } = {
      'AAPL': 28.5, 'GOOGL': 24.8, 'MSFT': 32.1, 'TSLA': 65.2,
      'AMZN': 45.7, 'META': 22.9, 'NVDA': 68.4, 'NFLX': 35.6,
      'ORCL': 18.2, 'CRM': 142.5, 'ADBE': 41.3, 'INTC': 12.8,
      'AMD': 158.7, 'PYPL': 18.9, 'UBER': -23.4, 'SPOT': -12.1
    };
    
    return peEstimates[symbol] || 25.0;
  }

  // Estimate EPS based on P/E and price
  private estimateEPS(symbol: string, price: number): number {
    const peRatio = this.estimatePERatio(symbol);
    return peRatio > 0 ? parseFloat((price / peRatio).toFixed(2)) : 0;
  }

  // Estimate dividend yield
  private estimateDividend(symbol: string): number {
    const dividendYields: { [key: string]: number } = {
      'AAPL': 0.43, 'GOOGL': 0, 'MSFT': 0.68, 'TSLA': 0,
      'AMZN': 0, 'META': 0.37, 'NVDA': 0.03, 'NFLX': 0,
      'ORCL': 1.54, 'CRM': 0, 'ADBE': 0, 'INTC': 1.53,
      'AMD': 0, 'PYPL': 0, 'UBER': 0, 'SPOT': 0
    };
    
    return dividendYields[symbol] || 0;
  }

  // Enhanced mock data generation
  private generateMockStockData(symbol: string): Stock {
    const basePrices: { [key: string]: number } = {
      'AAPL': 175, 'GOOGL': 138, 'MSFT': 415, 'TSLA': 248, 'AMZN': 128,
      'META': 325, 'NVDA': 435, 'NFLX': 385, 'ORCL': 115, 'CRM': 210
    };
    
    const basePrice = basePrices[symbol] || (50 + Math.random() * 400);
    const change = (Math.random() - 0.5) * 20;
    const changePercent = (change / basePrice) * 100;
    
    return {
      symbol,
      name: this.getCompanyName(symbol),
      price: Number(basePrice.toFixed(2)),
      change: Number(change.toFixed(2)),
      changePercent: Number(changePercent.toFixed(2)),
      volume: Math.floor(Math.random() * 10000000) + 1000000,
      marketCap: Math.floor(Math.random() * 1000000000000) + 10000000000,
      peRatio: Math.random() * 50 + 10,
      eps: Math.random() * 10 + 1,
      dividend: Math.random() * 5,
      sector: this.getSectorForSymbol(symbol),
      industry: 'Software',
      high: Number((basePrice * (1 + Math.random() * 0.05)).toFixed(2)),
      low: Number((basePrice * (1 - Math.random() * 0.05)).toFixed(2)),
      lastUpdate: new Date()
    };
  }

  // Real-time updates setup (respects Alpha Vantage rate limits)
  setupRealTimeUpdates(symbols: string[], callback: (data: Stock[]) => void): void {
    console.log('🔄 Setting up real-time updates...');
    
    // Clear any existing interval
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }
    
    // Alpha Vantage free tier: 5 calls per minute
    // With 5 symbols = 5 calls, update every 1 minute
    this.updateInterval = setInterval(async () => {
      if (!this.isPaused) {
        try {
          const updatedData = await this.getStockData(symbols);
          callback(updatedData);
          console.log('📊 Real-time data updated from Alpha Vantage');
        } catch (error) {
          console.error('Real-time update failed:', error);
        }
      } else {
        console.log('⏸️ Skipping update - data fetching is paused');
      }
    }, 60000); // Update every 1 minute (60,000ms)
  }

  // Legacy methods for backward compatibility
  async fetchStockQuote(symbol: string): Promise<Stock> {
    const results = await this.getStockData([symbol]);
    return results[0] || this.generateMockStockData(symbol);
  }

  async fetchMultipleStocks(symbols: string[]): Promise<Stock[]> {
    return this.getStockData(symbols);
  }

  async getPopularStocks(): Promise<Stock[]> {
    return this.getStockData();
  }

  async searchStocks(query: string): Promise<Stock[]> {
    const matchingSymbols = POPULAR_SYMBOLS.filter(symbol => 
      symbol.toLowerCase().includes(query.toLowerCase())
    );
    return this.getStockData(matchingSymbols);
  }

  // 🚀 NEW: Breakout Analysis Methods
  async getLiveStockDataWithBreakouts(symbols: string[] = POPULAR_SYMBOLS.slice(0, 8)): Promise<StockWithBreakout[]> {
    try {
      console.log('🔄 Fetching live stock data with breakout analysis...');
      
      // Get basic stock data
      const stockData = await this.getStockData(symbols);
      
      // Add breakout analysis to each stock
      const stocksWithBreakouts = breakoutAnalyzer.analyzeStocksForBreakouts(stockData);
      
      console.log('✅ Breakout analysis complete for', stocksWithBreakouts.length, 'stocks');
      console.log('🚀 Top breakout scores:', stocksWithBreakouts.slice(0, 3).map(s => 
        `${s.symbol}: ${s.breakout.breakoutScore} (${s.breakout.recommendation})`
      ));
      
      return stocksWithBreakouts;
      
    } catch (error) {
      console.error('❌ Error fetching breakout data:', error);
      // Fallback to basic stock data with minimal breakout analysis
      const basicStocks = await this.getStockData(symbols);
      return basicStocks.map(stock => ({
        ...stock,
        breakout: {
          symbol: stock.symbol,
          breakoutScore: 0,
          signals: [],
          recommendation: 'watch' as const,
          timeframe: '1 week',
          riskLevel: 'medium' as const
        }
      }));
    }
  }

  // Filter stocks by breakout potential
  filterBreakoutStocks(stocks: StockWithBreakout[], minScore: number = 40): StockWithBreakout[] {
    return breakoutAnalyzer.filterByBreakoutScore(stocks, minScore);
  }

  // Get stocks by breakout recommendation
  getStocksByBreakoutType(stocks: StockWithBreakout[], type: 'watch' | 'ready' | 'breaking_out'): StockWithBreakout[] {
    return breakoutAnalyzer.filterByRecommendation(stocks, type);
  }

  // Get only breakout candidates (ready + breaking_out)
  getBreakoutCandidates(stocks: StockWithBreakout[]): StockWithBreakout[] {
    return breakoutAnalyzer.getBreakoutCandidates(stocks);
  }

  // Cleanup methods
  stopRealTimeData() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
      console.log('🛑 Real-time updates stopped');
    }
    
    if (this.wsConnection) {
      this.wsConnection.close();
      this.wsConnection = null;
    }
    this.subscribers.clear();
  }

  // Pause/Resume methods
  pauseDataFetching() {
    this.isPaused = true;
    console.log('⏸️ Data fetching paused');
  }

  resumeDataFetching() {
    this.isPaused = false;
    console.log('▶️ Data fetching resumed');
  }

  // Legacy WebSocket methods (kept for compatibility)
  private subscribeToSymbol(symbol: string, callback: (symbol: string, data: Stock) => void) {
    if (!this.subscribers.has(symbol)) {
      this.subscribers.set(symbol, []);
    }
    this.subscribers.get(symbol)!.push((data: Stock) => callback(symbol, data));
  }

  private handleWebSocketMessage(message: WebSocketMessage, callback: (symbol: string, data: Stock) => void) {
    if (message.type === 'quote') {
      const subscribers = this.subscribers.get(message.symbol);
      if (subscribers) {
        const stockData = this.transformWebSocketData(message);
        subscribers.forEach(subscriber => subscriber(stockData));
      }
    }
  }

  private transformAlphaVantageData(quote: any): Stock {
    return {
      symbol: quote['01. symbol'],
      name: `${quote['01. symbol']} Inc.`,
      price: parseFloat(quote['05. price']),
      change: parseFloat(quote['09. change']),
      changePercent: parseFloat(quote['10. change percent'].replace('%', '')),
      volume: parseInt(quote['06. volume']),
      marketCap: 0,
      high: parseFloat(quote['03. high']),
      low: parseFloat(quote['04. low']),
      lastUpdate: new Date()
    };
  }

  private transformWebSocketData(message: WebSocketMessage): Stock {
    const data = message.data;
    return {
      symbol: message.symbol,
      name: `${message.symbol} Inc.`,
      price: data.price || 0,
      change: data.change || 0,
      changePercent: data.changePercent || 0,
      volume: data.volume || 0,
      marketCap: data.marketCap || 0,
      high: data.high || 0,
      low: data.low || 0,
      lastUpdate: new Date(message.timestamp)
    };
  }
}

// Export singleton instance
export const tradingViewAPI = new TradingViewAPI();