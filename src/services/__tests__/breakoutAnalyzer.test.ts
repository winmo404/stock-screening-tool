import breakoutAnalyzer from '../breakoutAnalyzer';
import { Stock } from '../../types/stock';

describe('BreakoutAnalyzer', () => {
  const mockStock: Stock = {
    symbol: 'AAPL',
    name: 'Apple Inc.',
    price: 175.50,
    change: 2.50,
    changePercent: 1.45,
    volume: 50000000,
    marketCap: 2800000000000,
    peRatio: 28.5,
    eps: 6.14,
    dividend: 0.43,
    sector: 'Technology',
    industry: 'Consumer Electronics',
    high: 177.00,
    low: 174.00,
    lastUpdate: new Date(),
  };

  describe('analyzeStocksForBreakouts', () => {
    it('should analyze stocks and return breakout data', () => {
      const stocks = [mockStock];
      const result = breakoutAnalyzer.analyzeStocksForBreakouts(stocks);

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('breakout');
      expect(result[0].breakout).toMatchObject({
        symbol: 'AAPL',
        breakoutScore: expect.any(Number),
        signals: expect.any(Array),
        recommendation: expect.stringMatching(/^(watch|ready|breaking_out)$/),
        timeframe: expect.any(String),
        riskLevel: expect.stringMatching(/^(low|medium|high)$/),
      });
    });

    it('should handle empty stock array', () => {
      const result = breakoutAnalyzer.analyzeStocksForBreakouts([]);
      expect(result).toHaveLength(0);
    });

    it('should calculate breakout scores between 0 and 100', () => {
      const stocks = [mockStock];
      const result = breakoutAnalyzer.analyzeStocksForBreakouts(stocks);

      expect(result[0].breakout.breakoutScore).toBeGreaterThanOrEqual(0);
      expect(result[0].breakout.breakoutScore).toBeLessThanOrEqual(100);
    });
  });

  describe('filterByBreakoutScore', () => {
    it('should filter stocks by minimum breakout score', () => {
      const stocksWithBreakouts = breakoutAnalyzer.analyzeStocksForBreakouts([mockStock]);
      const filtered = breakoutAnalyzer.filterByBreakoutScore(stocksWithBreakouts, 50);

      expect(Array.isArray(filtered)).toBe(true);
      // All filtered stocks should have breakout score >= 50
      filtered.forEach(stock => {
        expect(stock.breakout.breakoutScore).toBeGreaterThanOrEqual(50);
      });
    });

    it('should return empty array when no stocks meet criteria', () => {
      const stocksWithBreakouts = breakoutAnalyzer.analyzeStocksForBreakouts([mockStock]);
      const filtered = breakoutAnalyzer.filterByBreakoutScore(stocksWithBreakouts, 200); // Impossible score

      expect(filtered).toHaveLength(0);
    });
  });

  describe('filterByRecommendation', () => {
    it('should filter stocks by recommendation type', () => {
      const stocksWithBreakouts = breakoutAnalyzer.analyzeStocksForBreakouts([mockStock]);
      const ready = breakoutAnalyzer.filterByRecommendation(stocksWithBreakouts, 'ready');

      expect(Array.isArray(ready)).toBe(true);
      ready.forEach(stock => {
        expect(stock.breakout.recommendation).toBe('ready');
      });
    });

    it('should handle different recommendation types', () => {
      const stocksWithBreakouts = breakoutAnalyzer.analyzeStocksForBreakouts([mockStock]);
      
      const watch = breakoutAnalyzer.filterByRecommendation(stocksWithBreakouts, 'watch');
      const ready = breakoutAnalyzer.filterByRecommendation(stocksWithBreakouts, 'ready');
      const breakingOut = breakoutAnalyzer.filterByRecommendation(stocksWithBreakouts, 'breaking_out');

      expect(Array.isArray(watch)).toBe(true);
      expect(Array.isArray(ready)).toBe(true);
      expect(Array.isArray(breakingOut)).toBe(true);
    });
  });

  describe('getBreakoutCandidates', () => {
    it('should return stocks with ready or breaking_out recommendations', () => {
      const stocksWithBreakouts = breakoutAnalyzer.analyzeStocksForBreakouts([mockStock]);
      const candidates = breakoutAnalyzer.getBreakoutCandidates(stocksWithBreakouts);

      expect(Array.isArray(candidates)).toBe(true);
      candidates.forEach(stock => {
        expect(['ready', 'breaking_out']).toContain(stock.breakout.recommendation);
      });
    });

    it('should handle empty input array', () => {
      const candidates = breakoutAnalyzer.getBreakoutCandidates([]);
      expect(candidates).toHaveLength(0);
    });
  });

  describe('Edge Cases', () => {
    it('should handle stocks with extreme values', () => {
      const extremeStock: Stock = {
        ...mockStock,
        price: 0.01, // Very low price
        volume: 1000, // Low volume
        changePercent: -50, // Large negative change
      };

      const result = breakoutAnalyzer.analyzeStocksForBreakouts([extremeStock]);
      
      expect(result).toHaveLength(1);
      expect(result[0].breakout.breakoutScore).toBeGreaterThanOrEqual(0);
      expect(result[0].breakout.breakoutScore).toBeLessThanOrEqual(100);
    });

    it('should handle stocks with missing high/low data', () => {
      const incompleteStock: Stock = {
        ...mockStock,
        high: 0,
        low: 0,
      };

      const result = breakoutAnalyzer.analyzeStocksForBreakouts([incompleteStock]);
      
      expect(result).toHaveLength(1);
      expect(result[0].breakout).toBeDefined();
    });

    it('should handle multiple stocks with varied characteristics', () => {
      const stocks: Stock[] = [
        mockStock,
        { ...mockStock, symbol: 'GOOGL', price: 138, volume: 25000000 },
        { ...mockStock, symbol: 'TSLA', price: 248, volume: 75000000, changePercent: 5.2 },
      ];

      const result = breakoutAnalyzer.analyzeStocksForBreakouts(stocks);
      
      expect(result).toHaveLength(3);
      result.forEach(stock => {
        expect(stock.breakout).toBeDefined();
        expect(stock.breakout.symbol).toBe(stock.symbol);
      });
    });
  });
});