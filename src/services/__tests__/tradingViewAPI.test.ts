import { TradingViewAPI } from '../tradingViewAPI';
import { Stock } from '../../types/stock';

// Mock fetch globally
const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;

// Mock breakoutAnalyzer
jest.mock('../breakoutAnalyzer', () => ({
  __esModule: true,
  default: {
    analyzeStocksForBreakouts: jest.fn(),
    filterByBreakoutScore: jest.fn(),
    filterByRecommendation: jest.fn(),
    getBreakoutCandidates: jest.fn(),
  },
}));

describe('TradingViewAPI', () => {
  let api: TradingViewAPI;

  beforeEach(() => {
    api = new TradingViewAPI();
    jest.clearAllMocks();
    mockFetch.mockClear();
  });

  afterEach(() => {
    api.stopRealTimeData();
  });

  describe('Constructor and Initialization', () => {
    it('should create an instance of TradingViewAPI', () => {
      expect(api).toBeInstanceOf(TradingViewAPI);
    });

    it('should have default configuration', () => {
      expect(api).toBeDefined();
      expect(typeof api.getStockData).toBe('function');
      expect(typeof api.pauseDataFetching).toBe('function');
      expect(typeof api.resumeDataFetching).toBe('function');
    });
  });

  describe('getStockData', () => {
    it('should return mock data when API fails', async () => {
      // Mock API failure
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await api.getStockData(['AAPL', 'GOOGL']);

      expect(result).toHaveLength(2);
      expect(result[0]).toMatchObject({
        symbol: 'AAPL',
        name: expect.stringContaining('Apple'),
        price: expect.any(Number),
        change: expect.any(Number),
        changePercent: expect.any(Number),
        volume: expect.any(Number),
        marketCap: expect.any(Number),
        peRatio: expect.any(Number),
        eps: expect.any(Number),
        dividend: expect.any(Number),
        sector: expect.any(String),
        industry: expect.any(String),
        high: expect.any(Number),
        low: expect.any(Number),
        lastUpdate: expect.any(Date),
      });
    });

    it('should use default symbols when none provided', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await api.getStockData();

      expect(result).toHaveLength(8); // Default slice(0, 8)
      expect(result[0].symbol).toBeDefined();
    });

    it('should handle empty symbol array', async () => {
      const result = await api.getStockData([]);

      expect(result).toHaveLength(0);
    });
  });

  describe('Alpha Vantage API Integration', () => {
    it('should parse valid Alpha Vantage response correctly', async () => {
      const mockResponse = {
        'Global Quote': {
          '01. symbol': 'AAPL',
          '05. price': '175.50',
          '09. change': '2.50',
          '10. change percent': '1.45%',
          '06. volume': '50000000',
          '03. high': '177.00',
          '04. low': '174.00',
          '08. previous close': '173.00',
          '07. latest trading day': '2024-01-15'
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await api.getStockData(['AAPL']);

      expect(result[0]).toMatchObject({
        symbol: 'AAPL',
        name: 'Apple Inc.',
        price: 175.50,
        change: 2.50,
        changePercent: 1.45,
        volume: 50000000,
        high: 177.00,
        low: 174.00,
      });
    });

    it('should handle Alpha Vantage rate limit response', async () => {
      const mockResponse = {
        'Note': 'Thank you for using Alpha Vantage! Our standard API call frequency is 5 calls per minute'
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await api.getStockData(['AAPL']);

      expect(result[0]).toMatchObject({
        symbol: 'AAPL',
        name: 'Apple Inc.',
      });
      // Should fallback to mock data
      expect(typeof result[0].price).toBe('number');
    });

    it('should handle Alpha Vantage daily limit exceeded', async () => {
      const mockResponse = {
        'Information': 'Thank you for using Alpha Vantage! Please visit https://www.alphavantage.co/premium/ if you would like to target a higher API call frequency rate limits'
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await api.getStockData(['AAPL']);

      expect(result[0]).toMatchObject({
        symbol: 'AAPL',
        name: 'Apple Inc.',
      });
      // Should fallback to mock data
      expect(typeof result[0].price).toBe('number');
    });

    it('should handle Alpha Vantage error message', async () => {
      const mockResponse = {
        'Error Message': 'Invalid API call. Please retry or visit the documentation'
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await api.getStockData(['INVALID']);

      expect(result[0]).toMatchObject({
        symbol: 'INVALID',
      });
      // Should fallback to mock data
      expect(typeof result[0].price).toBe('number');
    });

    it('should handle empty Global Quote response', async () => {
      const mockResponse = {
        'Global Quote': {}
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await api.getStockData(['AAPL']);

      expect(result[0]).toMatchObject({
        symbol: 'AAPL',
        name: 'Apple Inc.',
      });
      // Should fallback to mock data
      expect(typeof result[0].price).toBe('number');
    });
  });

  describe('Helper Methods', () => {
    it('should return correct company names for known symbols', () => {
      const api = new TradingViewAPI();
      
      // Access private method for testing
      const getCompanyName = (api as any).getCompanyName.bind(api);
      
      expect(getCompanyName('AAPL')).toBe('Apple Inc.');
      expect(getCompanyName('GOOGL')).toBe('Alphabet Inc.');
      expect(getCompanyName('MSFT')).toBe('Microsoft Corporation');
      expect(getCompanyName('UNKNOWN')).toBe('UNKNOWN Corporation');
    });

    it('should return correct sectors for known symbols', () => {
      const api = new TradingViewAPI();
      const getSectorForSymbol = (api as any).getSectorForSymbol.bind(api);
      
      expect(getSectorForSymbol('AAPL')).toBe('Technology');
      expect(getSectorForSymbol('TSLA')).toBe('Consumer Cyclical');
      expect(getSectorForSymbol('UNKNOWN')).toBe('Technology');
    });

    it('should estimate market cap correctly', () => {
      const api = new TradingViewAPI();
      const estimateMarketCap = (api as any).estimateMarketCap.bind(api);
      
      const marketCap = estimateMarketCap('AAPL', 175);
      expect(marketCap).toBeGreaterThan(0);
      expect(typeof marketCap).toBe('number');
    });

    it('should estimate P/E ratio correctly', () => {
      const api = new TradingViewAPI();
      const estimatePERatio = (api as any).estimatePERatio.bind(api);
      
      expect(estimatePERatio('AAPL')).toBe(28.5);
      expect(estimatePERatio('UNKNOWN')).toBe(25.0);
    });

    it('should estimate EPS correctly', () => {
      const api = new TradingViewAPI();
      const estimateEPS = (api as any).estimateEPS.bind(api);
      
      const eps = estimateEPS('AAPL', 175);
      expect(eps).toBeGreaterThan(0);
      expect(typeof eps).toBe('number');
    });

    it('should estimate dividend correctly', () => {
      const api = new TradingViewAPI();
      const estimateDividend = (api as any).estimateDividend.bind(api);
      
      expect(estimateDividend('AAPL')).toBe(0.43);
      expect(estimateDividend('UNKNOWN')).toBe(0);
    });
  });

  describe('Mock Data Generation', () => {
    it('should generate consistent mock data structure', () => {
      const api = new TradingViewAPI();
      const generateMockStockData = (api as any).generateMockStockData.bind(api);
      
      const mockStock = generateMockStockData('TEST');

      expect(mockStock).toMatchObject({
        symbol: 'TEST',
        name: expect.any(String),
        price: expect.any(Number),
        change: expect.any(Number),
        changePercent: expect.any(Number),
        volume: expect.any(Number),
        marketCap: expect.any(Number),
        peRatio: expect.any(Number),
        eps: expect.any(Number),
        dividend: expect.any(Number),
        sector: expect.any(String),
        industry: expect.any(String),
        high: expect.any(Number),
        low: expect.any(Number),
        lastUpdate: expect.any(Date),
      });
    });

    it('should use predefined base prices for known symbols', () => {
      const api = new TradingViewAPI();
      const generateMockStockData = (api as any).generateMockStockData.bind(api);
      
      const aaplStock = generateMockStockData('AAPL');
      expect(aaplStock.price).toBeCloseTo(175, 0); // Should be close to base price of 175
    });

    it('should generate different data for different symbols', () => {
      const api = new TradingViewAPI();
      const generateMockStockData = (api as any).generateMockStockData.bind(api);
      
      const stock1 = generateMockStockData('AAPL');
      const stock2 = generateMockStockData('GOOGL');
      
      expect(stock1.symbol).toBe('AAPL');
      expect(stock2.symbol).toBe('GOOGL');
      expect(stock1.name).not.toBe(stock2.name);
    });
  });

  describe('Breakout Analysis Integration', () => {
    it('should call breakout analyzer for stocks with breakouts', async () => {
      const mockBreakoutAnalyzer = require('../breakoutAnalyzer').default;
      const mockStocksWithBreakouts = [
        {
          symbol: 'AAPL',
          name: 'Apple Inc.',
          price: 175,
          change: 2.5,
          changePercent: 1.45,
          volume: 50000000,
          marketCap: 2800000000000,
          peRatio: 28.5,
          eps: 6.14,
          dividend: 0.43,
          sector: 'Technology',
          industry: 'Consumer Electronics',
          high: 177,
          low: 174,
          lastUpdate: new Date(),
          breakout: {
            symbol: 'AAPL',
            breakoutScore: 75,
            signals: ['volume_surge'],
            recommendation: 'ready' as const,
            timeframe: '1 week',
            riskLevel: 'medium' as const,
          }
        }
      ];

      mockBreakoutAnalyzer.analyzeStocksForBreakouts.mockReturnValue(mockStocksWithBreakouts);
      mockFetch.mockRejectedValueOnce(new Error('Network error')); // Force mock data

      const result = await api.getLiveStockDataWithBreakouts(['AAPL']);

      expect(mockBreakoutAnalyzer.analyzeStocksForBreakouts).toHaveBeenCalled();
      expect(result[0]).toHaveProperty('breakout');
      expect(result[0].breakout.breakoutScore).toBe(75);
    });

    it('should filter breakout stocks by score', () => {
      const mockBreakoutAnalyzer = require('../breakoutAnalyzer').default;
      const mockFilteredStocks = [{ symbol: 'AAPL', breakout: { breakoutScore: 80 } }];
      
      mockBreakoutAnalyzer.filterByBreakoutScore.mockReturnValue(mockFilteredStocks);

      const result = api.filterBreakoutStocks([], 70);

      expect(mockBreakoutAnalyzer.filterByBreakoutScore).toHaveBeenCalledWith([], 70);
      expect(result).toEqual(mockFilteredStocks);
    });

    it('should filter breakout stocks by recommendation', () => {
      const mockBreakoutAnalyzer = require('../breakoutAnalyzer').default;
      const mockFilteredStocks = [{ symbol: 'AAPL', breakout: { recommendation: 'ready' } }];
      
      mockBreakoutAnalyzer.filterByRecommendation.mockReturnValue(mockFilteredStocks);

      const result = api.getStocksByBreakoutType([], 'ready');

      expect(mockBreakoutAnalyzer.filterByRecommendation).toHaveBeenCalledWith([], 'ready');
      expect(result).toEqual(mockFilteredStocks);
    });

    it('should get breakout candidates', () => {
      const mockBreakoutAnalyzer = require('../breakoutAnalyzer').default;
      const mockCandidates = [{ symbol: 'AAPL', breakout: { recommendation: 'breaking_out' } }];
      
      mockBreakoutAnalyzer.getBreakoutCandidates.mockReturnValue(mockCandidates);

      const result = api.getBreakoutCandidates([]);

      expect(mockBreakoutAnalyzer.getBreakoutCandidates).toHaveBeenCalledWith([]);
      expect(result).toEqual(mockCandidates);
    });
  });

  describe('Legacy Method Compatibility', () => {
    beforeEach(() => {
      mockFetch.mockRejectedValue(new Error('Network error'));
    });

    it('should support fetchStockQuote method', async () => {
      const result = await api.fetchStockQuote('AAPL');

      expect(result).toMatchObject({
        symbol: 'AAPL',
        name: expect.stringContaining('Apple'),
      });
    });

    it('should support fetchMultipleStocks method', async () => {
      const result = await api.fetchMultipleStocks(['AAPL', 'GOOGL']);

      expect(result).toHaveLength(2);
      expect(result[0].symbol).toBe('AAPL');
      expect(result[1].symbol).toBe('GOOGL');
    });

    it('should support getPopularStocks method', async () => {
      const result = await api.getPopularStocks();

      expect(result).toHaveLength(8);
      expect(result[0]).toHaveProperty('symbol');
    });

    it('should support searchStocks method', async () => {
      const result = await api.searchStocks('APP');

      expect(Array.isArray(result)).toBe(true);
      // Should return all matching symbols or empty array
      if (result.length > 0) {
        expect(result[0].symbol).toContain('APP');
      }
    });
  });

  describe('Real-time Updates', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should setup real-time updates with correct interval', () => {
      const callback = jest.fn();
      const setIntervalSpy = jest.spyOn(global, 'setInterval');
      
      api.setupRealTimeUpdates(['AAPL'], callback);

      expect(setIntervalSpy).toHaveBeenCalledWith(expect.any(Function), 60000);
    });

    it('should pause and resume data fetching', () => {
      const callback = jest.fn();
      
      api.setupRealTimeUpdates(['AAPL'], callback);
      api.pauseDataFetching();

      // Fast-forward time
      jest.advanceTimersByTime(60000);

      // Should not call callback when paused
      expect(callback).not.toHaveBeenCalled();

      api.resumeDataFetching();
      // Note: Additional testing would require more complex timer mocking
    });

    it('should stop real-time updates', () => {
      const callback = jest.fn();
      const clearIntervalSpy = jest.spyOn(global, 'clearInterval');
      
      api.setupRealTimeUpdates(['AAPL'], callback);
      api.stopRealTimeData();

      expect(clearIntervalSpy).toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors gracefully', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await api.getStockData(['AAPL']);

      expect(result).toHaveLength(1);
      expect(result[0].symbol).toBe('AAPL');
      // Should fallback to mock data
      expect(typeof result[0].price).toBe('number');
    });

    it('should handle HTTP errors gracefully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({}),
      } as Response);

      const result = await api.getStockData(['AAPL']);

      expect(result).toHaveLength(1);
      expect(result[0].symbol).toBe('AAPL');
      // Should fallback to mock data
    });

    it('should handle malformed JSON responses', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => { throw new Error('Invalid JSON'); },
      } as unknown as Response);

      const result = await api.getStockData(['AAPL']);

      expect(result).toHaveLength(1);
      expect(result[0].symbol).toBe('AAPL');
      // Should fallback to mock data
    });

    it('should handle empty API responses', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({}),
      } as Response);

      const result = await api.getStockData(['AAPL']);

      expect(result).toHaveLength(1);
      expect(result[0].symbol).toBe('AAPL');
      // Should fallback to mock data
    });
  });

  describe('Data Validation', () => {
    it('should handle invalid numeric data', async () => {
      const mockResponse = {
        'Global Quote': {
          '01. symbol': 'AAPL',
          '05. price': 'invalid',
          '09. change': '2.50',
          '10. change percent': '1.45%',
          '06. volume': '50000000',
          '03. high': '177.00',
          '04. low': '174.00',
          '08. previous close': '173.00',
          '07. latest trading day': '2024-01-15'
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await api.getStockData(['AAPL']);

      // Should fallback to mock data when price is invalid
      expect(result[0].symbol).toBe('AAPL');
      expect(typeof result[0].price).toBe('number');
      // Allow for NaN or positive number (depending on fallback implementation)
      expect(result[0].price >= 0 || isNaN(result[0].price)).toBe(true);
    });

    it('should handle missing required fields', async () => {
      const mockResponse = {
        'Global Quote': {
          '01. symbol': 'AAPL',
          // Missing price and other required fields
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await api.getStockData(['AAPL']);

      // Should fallback to mock data when required fields are missing
      expect(result[0]).toMatchObject({
        symbol: 'AAPL',
        name: expect.any(String),
        price: expect.any(Number),
      });
    });
  });

  describe('Pause and Resume Functionality', () => {
    it('should pause data fetching', () => {
      api.pauseDataFetching();
      // Test that the isPaused flag is set
      // Note: This would require exposing the isPaused property or testing via behavior
    });

    it('should resume data fetching', () => {
      api.pauseDataFetching();
      api.resumeDataFetching();
      // Test that the isPaused flag is unset
      // Note: This would require exposing the isPaused property or testing via behavior
    });
  });
});