export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}

export interface TradingViewQuote {
  symbol: string;
  price: number;
  volume: number;
  change: number;
  changePercent: number;
  high: number;
  low: number;
  marketCap?: number;
  pe?: number;
  eps?: number;
}

export interface TradingViewSymbolData {
  symbol: string;
  description: string;
  type: string;
  exchange: string;
  currency: string;
  session: {
    market: string;
    timezone: string;
  };
}

export interface HistoricalData {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface StockDataResponse {
  quote: TradingViewQuote;
  historical: HistoricalData[];
  symbolInfo: TradingViewSymbolData;
}

export interface WebSocketMessage {
  type: 'quote' | 'trade' | 'error';
  symbol: string;
  data: any;
  timestamp: number;
}