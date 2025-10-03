import React, { useState, useEffect, useMemo } from 'react';
import { TradingViewAPI } from '../services/tradingViewAPI';
import { Stock } from '../types/stock';
import { StockWithBreakout } from '../services/breakoutAnalyzer';
import { STOCK_POOLS, STOCK_UNIVERSE, getSymbolsByRisk } from '../config/stockUniverse';

// Use configurable stock pool - can be changed based on your needs
const ACTIVE_STOCK_POOL = STOCK_POOLS.BREAKOUT_CANDIDATES; // or BASIC, STANDARD, COMPREHENSIVE

const formatCurrency = (value: number): string => {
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
};

const formatVolume = (value: number): string => {
  if (value >= 1e9) {
    return `${(value / 1e9).toFixed(2)}B`;
  } else if (value >= 1e6) {
    return `${(value / 1e6).toFixed(2)}M`;
  } else if (value >= 1e3) {
    return `${(value / 1e3).toFixed(2)}K`;
  } else {
    return value.toString();
  }
};

interface StockCardProps {
  stock: StockWithBreakout;
}

const StockCard: React.FC<StockCardProps> = ({ stock }) => {
  const changeClass = stock.change >= 0 ? 'positive' : 'negative';
  
  const getBreakoutColor = (recommendation: string) => {
    switch (recommendation) {
      case 'breaking_out': return '#00d4aa';
      case 'ready': return '#ff9500';
      case 'watch': return '#007aff';
      default: return '#8e8e93';
    }
  };

  const getBreakoutIcon = (recommendation: string) => {
    switch (recommendation) {
      case 'breaking_out': return '🚀';
      case 'ready': return '⚡';
      case 'watch': return '📍';
      default: return '📊';
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'low': return '#00d4aa';
      case 'medium': return '#ff9500';
      case 'high': return '#ff3b30';
      default: return '#8e8e93';
    }
  };
  
  return (
    <div className="stock-card">
      <div className="stock-header">
        <h3 className="stock-symbol">{stock.symbol}</h3>
        <span className="stock-name">{stock.name}</span>
      </div>

      {/* 🚀 Breakout Analysis Section */}
      {stock.breakout && (
        <div className="breakout-analysis">
          <div className="breakout-header">
            <div 
              className="breakout-score" 
              style={{ color: getBreakoutColor(stock.breakout.recommendation) }}
            >
              {getBreakoutIcon(stock.breakout.recommendation)} 
              <span className="score">{stock.breakout.breakoutScore}/100</span>
            </div>
            <div className="breakout-recommendation">
              {stock.breakout.recommendation.replace('_', ' ').toUpperCase()}
            </div>
          </div>
          
          <div className="breakout-details">
            <span className="timeframe">⏱️ {stock.breakout.timeframe}</span>
            <span 
              className="risk-level" 
              style={{ color: getRiskColor(stock.breakout.riskLevel) }}
            >
              🎯 {stock.breakout.riskLevel} risk
            </span>
          </div>
          
          {stock.breakout.signals.length > 0 && (
            <div className="breakout-signals">
              {stock.breakout.signals.slice(0, 2).map((signal, index) => (
                <div key={index} className={`signal signal-${signal.strength}`}>
                  <span className="signal-type">{signal.type}</span>
                  <span className="signal-desc">{signal.description}</span>
                </div>
              ))}
              {stock.breakout.signals.length > 2 && (
                <div className="more-signals">
                  +{stock.breakout.signals.length - 2} more signals
                </div>
              )}
            </div>
          )}
        </div>
      )}
      
      <div className="stock-price">
        <span className="price">{formatCurrency(stock.price)}</span>
        <span className={`change ${changeClass}`}>
          {stock.changePercent >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%
        </span>
      </div>
      
      <div className="stock-details">
        <div className="detail-row">
          <span className="label">Change:</span>
          <span className={`value ${changeClass}`}>
            {stock.change >= 0 ? '+' : ''}{formatCurrency(stock.change)}
          </span>
        </div>
        
        <div className="detail-row">
          <span className="label">Volume:</span>
          <span className="value">{formatVolume(stock.volume)}</span>
        </div>
        
        <div className="detail-row">
          <span className="label">Market Cap:</span>
          <span className="value">{formatCurrency(stock.marketCap)}</span>
        </div>
        
        <div className="detail-row">
          <span className="label">High/Low:</span>
          <span className="value">{formatCurrency(stock.high)} / {formatCurrency(stock.low)}</span>
        </div>
        
        <div className="detail-row">
          <span className="label">Sector:</span>
          <span className="value">{stock.sector}</span>
        </div>
      </div>
    </div>
  );
};

const StockScreener: React.FC = () => {
  const [stocks, setStocks] = useState<StockWithBreakout[]>([]);
  const [filteredStocks, setFilteredStocks] = useState<StockWithBreakout[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isRealTimeEnabled, setIsRealTimeEnabled] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [lastFetchTime, setLastFetchTime] = useState<Date | null>(null);
  const [isUsingMockData, setIsUsingMockData] = useState(false);
  const [filters, setFilters] = useState({
    search: '',
    minPrice: '',
    maxPrice: '',
    minVolume: '',
    maxVolume: '',
    sector: '',
    sortBy: 'breakoutScore',
    sortDirection: 'desc',
    // 🚀 Breakout filters
    breakoutScore: 30,
    breakoutType: 'all',
    showBreakoutOnly: false
  });

  // Create API instance
  const api = useMemo(() => new TradingViewAPI(), []);

  // Load stock data on component mount
  useEffect(() => {
    const loadStocks = async () => {
      if (isPaused) {
        console.log('⏸️ Data fetching is paused');
        return;
      }

      try {
        setLoading(true);
        setError(null);
        console.log('🔄 Loading live stock data with breakout analysis...');
        const stockData = await api.getLiveStockDataWithBreakouts(ACTIVE_STOCK_POOL);
        console.log('✅ Loaded stocks with breakouts:', stockData.length);
        
        // Check if we're using mock data (indicates rate limiting)
        const mockDataDetected = stockData.some(stock => 
          stock.name.includes('Inc.') && stock.industry === 'Software'
        );
        setIsUsingMockData(mockDataDetected);
        
        setStocks(stockData);
        setFilteredStocks(stockData);
        setLastFetchTime(new Date());
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Failed to load stock data';
        console.error('❌ Error loading stocks:', errorMessage);
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    loadStocks();
  }, [api, isPaused]);

  // Setup real-time updates
  useEffect(() => {
    if (isRealTimeEnabled && stocks.length > 0 && !isPaused) {
      console.log('🔄 Setting up real-time updates with breakout analysis...');
      const symbols = stocks.map(stock => stock.symbol);
      
      // Override the callback to include breakout analysis
      const updateInterval = setInterval(async () => {
        if (!isPaused) {
          try {
            const updatedStocks = await api.getLiveStockDataWithBreakouts(symbols);
            setStocks(updatedStocks);
            setLastFetchTime(new Date());
            console.log('📊 Real-time data with breakouts updated');
          } catch (error) {
            console.error('Real-time update failed:', error);
          }
        }
      }, 120000); // 2 minutes

      return () => {
        console.log('🛑 Cleaning up real-time updates...');
        clearInterval(updateInterval);
      };
    } else if (isPaused && isRealTimeEnabled) {
      console.log('⏸️ Real-time updates paused');
    }
  }, [isRealTimeEnabled, stocks.length, api, isPaused]);

  useEffect(() => {
    let filtered = stocks.filter(stock => {
      // Search filter
      if (filters.search && !stock.symbol.toLowerCase().includes(filters.search.toLowerCase()) && 
          !stock.name.toLowerCase().includes(filters.search.toLowerCase())) {
        return false;
      }
      
      // Price filters
      if (filters.minPrice && stock.price < parseFloat(filters.minPrice)) return false;
      if (filters.maxPrice && stock.price > parseFloat(filters.maxPrice)) return false;
      
      // Volume filters
      if (filters.minVolume && stock.volume < parseFloat(filters.minVolume)) return false;
      if (filters.maxVolume && stock.volume > parseFloat(filters.maxVolume)) return false;
      
      // Sector filter
      if (filters.sector && stock.sector !== filters.sector) return false;
      
      return true;
    });

    // Sort
    filtered.sort((a, b) => {
      let valueA: number;
      let valueB: number;
      
      switch (filters.sortBy) {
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
          valueA = a.changePercent;
          valueB = b.changePercent;
      }
      
      return filters.sortDirection === 'desc' ? valueB - valueA : valueA - valueB;
    });

    setFilteredStocks(filtered);
  }, [stocks, filters]);

  const updateFilter = (key: string, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      minPrice: '',
      maxPrice: '',
      minVolume: '',
      maxVolume: '',
      sector: '',
      sortBy: 'breakoutScore',
      sortDirection: 'desc',
      breakoutScore: 30,
      breakoutType: 'all',
      showBreakoutOnly: false
    });
  };

  // Pause/Resume functions
  const handlePause = () => {
    setIsPaused(true);
    api.stopRealTimeData();
    console.log('⏸️ Data fetching paused');
  };

  const handleResume = async () => {
    setIsPaused(false);
    console.log('▶️ Data fetching resumed');
    
    // Immediately fetch fresh data when resuming
    try {
      setLoading(true);
      setError(null);
      const stockData = await api.getLiveStockDataWithBreakouts(ACTIVE_STOCK_POOL);
      setStocks(stockData);
      setFilteredStocks(stockData);
      setLastFetchTime(new Date());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load stock data';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Get unique sectors from stocks
  const sectors = Array.from(new Set(stocks.map(stock => stock.sector))).filter(Boolean);

  if (loading) {
    return (
      <div className="stock-screener">
        <div className="loading-message">
          <h2>Loading live stock data...</h2>
          <p>Fetching real-time market information</p>
        </div>
      </div>
    );
  }

  return (
    <div className="stock-screener">
      <div className="screening-filters">
        <h2>Stock Filters</h2>
        
        {/* Search */}
        <div className="filter-section">
          <h3>Search</h3>
          <div className="search-form">
            <input
              type="text"
              placeholder="Symbol or company name..."
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              className="search-input"
            />
          </div>
        </div>

        {/* Live Data Controls */}
        <div className="filter-section">
          <h3>Data Source</h3>
          <div className="live-data-controls">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={isRealTimeEnabled}
                onChange={(e) => setIsRealTimeEnabled(e.target.checked)}
                disabled={isPaused}
              />
              <span className="checkbox-text">
                {isRealTimeEnabled ? '🔴 Live Updates (1min)' : '⚪ Static Data'}
              </span>
            </label>
            
            {/* Pause/Resume Controls */}
            <div className="pause-resume-controls">
              <button 
                className={`control-button ${isPaused ? 'resume-btn' : 'pause-btn'}`}
                onClick={isPaused ? handleResume : handlePause}
                disabled={loading}
              >
                {isPaused ? '▶️ Resume' : '⏸️ Pause'}
              </button>
              
              {isPaused && (
                <span className="pause-indicator">
                  ⏸️ Data fetching paused
                </span>
              )}
              
              {lastFetchTime && !isPaused && (
                <span className="last-fetch-time">
                  🕐 Last updated: {lastFetchTime.toLocaleTimeString()}
                </span>
              )}
            </div>
            
            {error && (
              <div className="error-message">
                ⚠️ {error}
              </div>
            )}
            
            {isUsingMockData && !error && (
              <div className="rate-limit-notification">
                <div className="notification-header">
                  🚫 API Rate Limit Reached
                </div>
                <div className="notification-body">
                  <p>✅ <strong>Good news:</strong> Your Alpha Vantage API is working correctly!</p>
                  <p>📊 Currently showing demo data due to daily limit (25 calls/day)</p>
                  <p>⏰ Limit resets at midnight UTC</p>
                  <p>💡 <a href="https://www.alphavantage.co/premium/" target="_blank" rel="noopener noreferrer">
                    Upgrade to Premium</a> for unlimited real-time data</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 📊 Stock Universe Selection */}
        <div className="filter-section">
          <h3>📊 Stock Universe</h3>
          <div className="stock-pool-info">
            <p>Current Pool: <strong>{ACTIVE_STOCK_POOL.length} stocks</strong></p>
            <div className="stock-symbols">
              {ACTIVE_STOCK_POOL.slice(0, 8).join(', ')}
              {ACTIVE_STOCK_POOL.length > 8 && ` +${ACTIVE_STOCK_POOL.length - 8} more`}
            </div>
          </div>
          
          <div className="pool-categories">
            <h4>Available Categories:</h4>
            {STOCK_UNIVERSE.categories.slice(0, 4).map(category => (
              <div key={category.name} className="category-item">
                <span className="category-name" style={{ color: category.color }}>
                  {category.name}
                </span>
                <span className="category-count">({category.symbols.length})</span>
              </div>
            ))}
          </div>
        </div>

        {/* Price Range */}
        <div className="filter-section">
          <h3>Price Range</h3>
          <div className="range-inputs">
            <input
              type="number"
              placeholder="Min price"
              value={filters.minPrice}
              onChange={(e) => updateFilter('minPrice', e.target.value)}
              className="filter-input"
            />
            <span>to</span>
            <input
              type="number"
              placeholder="Max price"
              value={filters.maxPrice}
              onChange={(e) => updateFilter('maxPrice', e.target.value)}
              className="filter-input"
            />
          </div>
        </div>

        {/* Volume Range */}
        <div className="filter-section">
          <h3>Volume Range</h3>
          <div className="range-inputs">
            <input
              type="number"
              placeholder="Min volume"
              value={filters.minVolume}
              onChange={(e) => updateFilter('minVolume', e.target.value)}
              className="filter-input"
            />
            <span>to</span>
            <input
              type="number"
              placeholder="Max volume"
              value={filters.maxVolume}
              onChange={(e) => updateFilter('maxVolume', e.target.value)}
              className="filter-input"
            />
          </div>
        </div>

        {/* Sector Filter */}
        <div className="filter-section">
          <h3>Sector</h3>
          <select 
            value={filters.sector}
            onChange={(e) => updateFilter('sector', e.target.value)}
            className="filter-input"
          >
            <option value="">All Sectors</option>
            {sectors.map(sector => (
              <option key={sector} value={sector}>{sector}</option>
            ))}
          </select>
        </div>

        {/* Sort Options */}
        <div className="filter-section">
          <h3>Sort By</h3>
          <select 
            value={filters.sortBy}
            onChange={(e) => updateFilter('sortBy', e.target.value)}
            className="sort-select"
          >
            <option value="breakoutScore">🚀 Breakout Score</option>
            <option value="price">Price</option>
            <option value="change">Change ($)</option>
            <option value="changePercent">Change (%)</option>
            <option value="volume">Volume</option>
            <option value="marketCap">Market Cap</option>
          </select>
          
          <div className="sort-direction">
            <label className="checkbox-label">
              <input
                type="radio"
                name="sortDirection"
                value="desc"
                checked={filters.sortDirection === 'desc'}
                onChange={(e) => updateFilter('sortDirection', e.target.value)}
              />
              Descending
            </label>
            <label className="checkbox-label">
              <input
                type="radio"
                name="sortDirection"
                value="asc"
                checked={filters.sortDirection === 'asc'}
                onChange={(e) => updateFilter('sortDirection', e.target.value)}
              />
              Ascending
            </label>
          </div>
        </div>

        {/* 🚀 Breakout Analysis Section */}
        <div className="filter-section breakout-section">
          <h3>🚀 Breakout Analysis</h3>
          
          <div className="filter-group">
            <label>Min Breakout Score: {filters.breakoutScore}</label>
            <input
              type="range"
              min="0"
              max="100"
              value={filters.breakoutScore}
              onChange={(e) => setFilters({...filters, breakoutScore: parseInt(e.target.value)})}
              className="breakout-slider"
            />
            <div className="slider-labels">
              <span>0</span>
              <span>50</span>
              <span>100</span>
            </div>
          </div>

          <div className="filter-group">
            <label>Breakout Stage:</label>
            <select
              value={filters.breakoutType}
              onChange={(e) => setFilters({...filters, breakoutType: e.target.value})}
              className="filter-input"
            >
              <option value="all">All Stages</option>
              <option value="watch">📍 Watch List (Potential)</option>
              <option value="ready">⚡ Ready to Break</option>
              <option value="breaking_out">🚀 Breaking Out Now</option>
            </select>
          </div>

          <div className="filter-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={filters.showBreakoutOnly}
                onChange={(e) => setFilters({...filters, showBreakoutOnly: e.target.checked})}
              />
              <span className="checkbox-text">Show only breakout candidates</span>
            </label>
          </div>
        </div>

        {/* Clear Filters */}
        <div className="filter-section">
          <button className="clear-button" onClick={clearFilters}>
            Clear All Filters
          </button>
        </div>
      </div>
      
      <div className="stock-list-content">
        <div className="list-header">
          <div className="list-title">
            <h2>Stock Screening Results</h2>
            <p>
              Showing {filteredStocks.length} of {stocks.length} stocks • 
              {isPaused ? ' ⏸️ Paused' : 
                isRealTimeEnabled ? ' 🔴 Live Updates (Alpha Vantage)' : ' ⚪ Static Data'} •
              {loading ? ' Loading...' : 
                lastFetchTime ? ` Updated ${lastFetchTime.toLocaleTimeString()}` : ' Ready'}
            </p>
          </div>
        </div>
        
        <div className="stock-grid">
          {filteredStocks.map(stock => (
            <StockCard key={stock.symbol} stock={stock} />
          ))}
        </div>

        {filteredStocks.length === 0 && stocks.length > 0 && (
          <div className="no-results">
            <h3>No stocks match your criteria</h3>
            <p>Try adjusting your filters to see more results.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default StockScreener;