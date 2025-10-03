// Stock Universe Configuration
// This file defines all available stocks for screening

export interface StockCategory {
  name: string;
  description: string;
  symbols: string[];
  color: string;
}

export interface StockUniverse {
  categories: StockCategory[];
  getAllSymbols: () => string[];
  getByCategory: (categoryName: string) => string[];
  getTopStocks: (count: number) => string[];
}

// Define stock categories for better organization
export const STOCK_CATEGORIES: StockCategory[] = [
  {
    name: 'Mega Cap Tech',
    description: 'Large technology companies with market cap > $500B',
    symbols: ['AAPL', 'GOOGL', 'MSFT', 'META', 'NVDA'],
    color: '#007AFF'
  },
  {
    name: 'Growth & Innovation', 
    description: 'High-growth companies disrupting industries',
    symbols: ['TSLA', 'AMZN', 'NFLX', 'UBER', 'SPOT'],
    color: '#34C759'
  },
  {
    name: 'Enterprise Software',
    description: 'B2B software and cloud service providers',
    symbols: ['ORCL', 'CRM', 'ADBE', 'SNOW', 'PLTR'],
    color: '#FF9500'
  },
  {
    name: 'Semiconductors',
    description: 'Chip manufacturers and semiconductor companies',
    symbols: ['INTC', 'AMD', 'QCOM', 'AVGO', 'MU'],
    color: '#FF3B30'
  },
  {
    name: 'Fintech & Payments',
    description: 'Financial technology and payment processors',
    symbols: ['PYPL', 'SQ', 'HOOD', 'COIN', 'V'],
    color: '#AF52DE'
  },
  {
    name: 'Healthcare & Biotech',
    description: 'Healthcare and biotechnology companies',
    symbols: ['JNJ', 'PFE', 'MRNA', 'GILD', 'BIIB'],
    color: '#FF2D92'
  },
  {
    name: 'Energy & Materials',
    description: 'Energy, oil, and raw materials companies',
    symbols: ['XOM', 'CVX', 'COP', 'EOG', 'SLB'],
    color: '#8E8E93'
  },
  {
    name: 'Consumer Discretionary',
    description: 'Retail, entertainment, and consumer goods',
    symbols: ['DIS', 'NKE', 'SBUX', 'HD', 'MCD'],
    color: '#00D4AA'
  },
  {
    name: 'Financial Services',
    description: 'Banks, insurance, and financial institutions',
    symbols: ['JPM', 'BAC', 'WFC', 'GS', 'MS'],
    color: '#5856D6'
  },
  {
    name: 'ETFs & Index Funds',
    description: 'Popular exchange-traded funds',
    symbols: ['SPY', 'QQQ', 'IWM', 'VTI', 'ARKK'],
    color: '#FFCC02'
  }
];

// Create the stock universe configuration
export const STOCK_UNIVERSE: StockUniverse = {
  categories: STOCK_CATEGORIES,
  
  getAllSymbols(): string[] {
    return this.categories.flatMap(category => category.symbols);
  },
  
  getByCategory(categoryName: string): string[] {
    const category = this.categories.find(cat => cat.name === categoryName);
    return category ? category.symbols : [];
  },
  
  getTopStocks(count: number): string[] {
    // Return the most popular stocks from major categories
    const topStocks = [
      ...this.getByCategory('Mega Cap Tech'),
      ...this.getByCategory('Growth & Innovation'),
      ...this.getByCategory('Enterprise Software').slice(0, 2),
      ...this.getByCategory('Semiconductors').slice(0, 2),
      ...this.getByCategory('Fintech & Payments').slice(0, 2)
    ];
    return topStocks.slice(0, count);
  }
};

// Default configurations for different use cases
export const STOCK_POOLS = {
  // For API rate limit compliance (Alpha Vantage free tier)
  BASIC: STOCK_UNIVERSE.getTopStocks(5),
  
  // For moderate scanning (good for premium Alpha Vantage)
  STANDARD: STOCK_UNIVERSE.getTopStocks(20),
  
  // For comprehensive analysis (requires high-tier API plan)
  COMPREHENSIVE: STOCK_UNIVERSE.getAllSymbols(),
  
  // Category-specific pools
  TECH_ONLY: [
    ...STOCK_UNIVERSE.getByCategory('Mega Cap Tech'),
    ...STOCK_UNIVERSE.getByCategory('Enterprise Software'),
    ...STOCK_UNIVERSE.getByCategory('Semiconductors')
  ],
  
  GROWTH_FOCUS: [
    ...STOCK_UNIVERSE.getByCategory('Growth & Innovation'),
    ...STOCK_UNIVERSE.getByCategory('Fintech & Payments'),
    ...STOCK_UNIVERSE.getByCategory('Healthcare & Biotech')
  ],
  
  // Custom breakout-focused selection (high liquidity, high volatility)
  BREAKOUT_CANDIDATES: [
    'AAPL', 'GOOGL', 'MSFT', 'TSLA', 'NVDA', 'META', 'AMZN', 'NFLX',
    'AMD', 'PYPL', 'CRM', 'UBER', 'COIN', 'ARKK', 'QQQ'
  ]
};

// Export default symbol list for backward compatibility
export const POPULAR_SYMBOLS = STOCK_POOLS.BASIC;

// Helper function to get symbols by risk profile
export function getSymbolsByRisk(riskLevel: 'conservative' | 'moderate' | 'aggressive'): string[] {
  switch (riskLevel) {
    case 'conservative':
      return ['AAPL', 'MSFT', 'GOOGL', 'JPM', 'JNJ', 'PFE', 'DIS', 'HD'];
    case 'moderate':
      return STOCK_POOLS.STANDARD;
    case 'aggressive':
      return ['TSLA', 'NVDA', 'COIN', 'ARKK', 'MRNA', 'PLTR', 'HOOD', 'AMC'];
    default:
      return STOCK_POOLS.BASIC;
  }
}

// Helper function to get symbols by market cap
export function getSymbolsByMarketCap(cap: 'mega' | 'large' | 'mid' | 'small'): string[] {
  switch (cap) {
    case 'mega':
      return ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'META', 'NVDA'];
    case 'large':
      return STOCK_POOLS.TECH_ONLY;
    case 'mid':
      return ['UBER', 'SPOT', 'COIN', 'HOOD', 'PLTR', 'SNOW'];
    case 'small':
      return ['GME', 'AMC', 'BBBY', 'CLOV']; // Meme stocks / small caps
    default:
      return STOCK_POOLS.BASIC;
  }
}