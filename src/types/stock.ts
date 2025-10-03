export interface PricePoint {
  date: string;
  price: number;
  volume: number;
  high: number;
  low: number;
  open: number;
  close: number;
}

export interface Stock {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap: number;
  peRatio?: number;
  eps?: number;
  dividend?: number;
  sector?: string;
  industry?: string;
  high: number;
  low: number;
  lastUpdate: Date;
  priceHistory?: PricePoint[];
}

export interface StockQuote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  timestamp: number;
}

export interface StockFilterCriteria {
  minPrice?: number;
  maxPrice?: number;
  minVolume?: number;
  maxVolume?: number;
  minMarketCap?: number;
  maxMarketCap?: number;
  sectors?: string[];
  minPE?: number;
  maxPE?: number;
  sortBy?: 'price' | 'change' | 'changePercent' | 'volume' | 'marketCap';
  sortDirection?: 'asc' | 'desc';
}