import { Stock, StockFilterCriteria } from '../types/stock';

export class DataProcessor {
  // Filter stocks based on criteria
  static filterStocks(stocks: Stock[], criteria: StockFilterCriteria): Stock[] {
    return stocks.filter(stock => {
      // Price filtering
      if (criteria.minPrice && stock.price < criteria.minPrice) return false;
      if (criteria.maxPrice && stock.price > criteria.maxPrice) return false;
      
      // Volume filtering
      if (criteria.minVolume && stock.volume < criteria.minVolume) return false;
      if (criteria.maxVolume && stock.volume > criteria.maxVolume) return false;
      
      // Market cap filtering
      if (criteria.minMarketCap && stock.marketCap < criteria.minMarketCap) return false;
      if (criteria.maxMarketCap && stock.marketCap > criteria.maxMarketCap) return false;
      
      // P/E ratio filtering
      if (criteria.minPE && stock.peRatio && stock.peRatio < criteria.minPE) return false;
      if (criteria.maxPE && stock.peRatio && stock.peRatio > criteria.maxPE) return false;
      
      // Sector filtering
      if (criteria.sectors && criteria.sectors.length > 0) {
        if (!stock.sector || !criteria.sectors.includes(stock.sector)) return false;
      }
      
      return true;
    });
  }

  // Sort stocks based on criteria
  static sortStocks(stocks: Stock[], sortBy: string, direction: 'asc' | 'desc' = 'desc'): Stock[] {
    const sortedStocks = [...stocks];
    
    sortedStocks.sort((a, b) => {
      let valueA: number;
      let valueB: number;
      
      switch (sortBy) {
        case 'price':
          valueA = a.price;
          valueB = b.price;
          break;
        case 'change':
          valueA = a.change;
          valueB = b.change;
          break;
        case 'changePercent':
          valueA = a.changePercent;
          valueB = b.changePercent;
          break;
        case 'volume':
          valueA = a.volume;
          valueB = b.volume;
          break;
        case 'marketCap':
          valueA = a.marketCap;
          valueB = b.marketCap;
          break;
        default:
          valueA = a.price;
          valueB = b.price;
      }
      
      if (direction === 'asc') {
        return valueA - valueB;
      } else {
        return valueB - valueA;
      }
    });
    
    return sortedStocks;
  }

  // Process and filter stocks
  static processStocks(stocks: Stock[], criteria: StockFilterCriteria): Stock[] {
    let processedStocks = this.filterStocks(stocks, criteria);
    
    if (criteria.sortBy) {
      processedStocks = this.sortStocks(
        processedStocks, 
        criteria.sortBy, 
        criteria.sortDirection || 'desc'
      );
    }
    
    return processedStocks;
  }

  // Calculate portfolio metrics
  static calculateMetrics(stocks: Stock[]) {
    if (stocks.length === 0) {
      return {
        totalStocks: 0,
        avgPrice: 0,
        avgChange: 0,
        totalVolume: 0,
        gainers: 0,
        losers: 0
      };
    }

    const totalPrice = stocks.reduce((sum, stock) => sum + stock.price, 0);
    const totalChange = stocks.reduce((sum, stock) => sum + stock.change, 0);
    const totalVolume = stocks.reduce((sum, stock) => sum + stock.volume, 0);
    const gainers = stocks.filter(stock => stock.change > 0).length;
    const losers = stocks.filter(stock => stock.change < 0).length;

    return {
      totalStocks: stocks.length,
      avgPrice: Number((totalPrice / stocks.length).toFixed(2)),
      avgChange: Number((totalChange / stocks.length).toFixed(2)),
      totalVolume,
      gainers,
      losers
    };
  }

  // Format currency values
  static formatCurrency(value: number): string {
    if (value >= 1e12) {
      return `$${(value / 1e12).toFixed(2)}T`;
    } else if (value >= 1e9) {
      return `$${(value / 1e9).toFixed(2)}B`;
    } else if (value >= 1e6) {
      return `$${(value / 1e6).toFixed(2)}M`;
    } else if (value >= 1e3) {
      return `$${(value / 1e3).toFixed(2)}K`;
    } else {
      return `$${value.toFixed(2)}`;
    }
  }

  // Format volume values
  static formatVolume(value: number): string {
    if (value >= 1e9) {
      return `${(value / 1e9).toFixed(2)}B`;
    } else if (value >= 1e6) {
      return `${(value / 1e6).toFixed(2)}M`;
    } else if (value >= 1e3) {
      return `${(value / 1e3).toFixed(2)}K`;
    } else {
      return value.toString();
    }
  }

  // Format percentage values
  static formatPercentage(value: number): string {
    const sign = value >= 0 ? '+' : '';
    return `${sign}${value.toFixed(2)}%`;
  }
}