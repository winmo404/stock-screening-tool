import React, { useEffect, useState, useCallback } from 'react';
import { tradingViewAPI } from '../services/tradingViewAPI';
import { DataProcessor } from '../services/dataProcessor';
import { Stock, StockFilterCriteria } from '../types/stock';
import StockCard from './StockCard';
import ScreeningFilters from './ScreeningFilters';

const StockList: React.FC = () => {
    const [stocks, setStocks] = useState<Stock[]>([]);
    const [filteredStocks, setFilteredStocks] = useState<Stock[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string>('');
    const [filters, setFilters] = useState<StockFilterCriteria>({
        sortBy: 'changePercent',
        sortDirection: 'desc'
    });
    const [selectedStock, setSelectedStock] = useState<Stock | null>(null);
    const [realTimeEnabled, setRealTimeEnabled] = useState<boolean>(false);

    // Load initial popular stocks
    useEffect(() => {
        const loadInitialStocks = async () => {
            setLoading(true);
            setError('');
            try {
                const data = await tradingViewAPI.getPopularStocks();
                setStocks(data);
                setFilteredStocks(DataProcessor.processStocks(data, filters));
            } catch (error) {
                console.error("Error fetching stock data:", error);
                setError('Failed to load stock data. Please try again.');
            } finally {
                setLoading(false);
            }
        };

        loadInitialStocks();
    }, []);

    // Apply filters when filters or stocks change
    useEffect(() => {
        const processed = DataProcessor.processStocks(stocks, filters);
        setFilteredStocks(processed);
    }, [stocks, filters]);

    // Handle filter changes
    const handleFilterChange = useCallback((newFilters: StockFilterCriteria) => {
        setFilters(newFilters);
    }, []);

    // Handle stock search
    const handleSearch = useCallback(async (query: string) => {
        setLoading(true);
        setError('');
        try {
            const searchResults = await tradingViewAPI.searchStocks(query);
            setStocks(searchResults);
        } catch (error) {
            console.error("Error searching stocks:", error);
            setError('Failed to search stocks. Please try again.');
        } finally {
            setLoading(false);
        }
    }, []);

    // Handle stock card click
    const handleStockClick = useCallback((stock: Stock) => {
        setSelectedStock(stock);
    }, []);

    // Toggle real-time data
    const toggleRealTime = useCallback(() => {
        if (realTimeEnabled) {
            tradingViewAPI.stopRealTimeData();
            setRealTimeEnabled(false);
        } else {
            // Start periodic updates instead of real-time streaming
            const symbols = stocks.map(stock => stock.symbol);
            const updateInterval = setInterval(async () => {
                try {
                    const updatedStocks = await tradingViewAPI.fetchMultipleStocks(symbols);
                    setStocks(updatedStocks);
                } catch (error) {
                    console.error('Error updating stocks:', error);
                }
            }, 30000); // Update every 30 seconds
            
            // Store interval for cleanup
            tradingViewAPI['updateInterval'] = updateInterval;
            setRealTimeEnabled(true);
        }
    }, [realTimeEnabled, stocks]);

    // Load popular stocks
    const loadPopularStocks = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const data = await tradingViewAPI.getPopularStocks();
            setStocks(data);
        } catch (error) {
            console.error("Error loading popular stocks:", error);
            setError('Failed to load popular stocks. Please try again.');
        } finally {
            setLoading(false);
        }
    }, []);

    const metrics = DataProcessor.calculateMetrics(filteredStocks);

    return (
        <div className="stock-list-container">
            <ScreeningFilters 
                onFilterChange={handleFilterChange}
                onSearch={handleSearch}
            />
            
            <div className="stock-list-content">
                {/* Header with controls */}
                <div className="list-header">
                    <div className="list-title">
                        <h2>Stock Screening Results</h2>
                        <p>Showing {filteredStocks.length} of {stocks.length} stocks</p>
                    </div>
                    
                    <div className="list-controls">
                        <button 
                            className="control-button"
                            onClick={loadPopularStocks}
                            disabled={loading}
                        >
                            Load Popular Stocks
                        </button>
                        
                        <button 
                            className={`control-button ${realTimeEnabled ? 'active' : ''}`}
                            onClick={toggleRealTime}
                            disabled={loading}
                        >
                            {realTimeEnabled ? 'Stop' : 'Start'} Real-time
                        </button>
                    </div>
                </div>

                {/* Metrics Summary */}
                <div className="metrics-summary">
                    <div className="metric">
                        <span className="metric-label">Total Stocks:</span>
                        <span className="metric-value">{metrics.totalStocks}</span>
                    </div>
                    <div className="metric">
                        <span className="metric-label">Avg Price:</span>
                        <span className="metric-value">{DataProcessor.formatCurrency(metrics.avgPrice)}</span>
                    </div>
                    <div className="metric">
                        <span className="metric-label">Avg Change:</span>
                        <span className={`metric-value ${metrics.avgChange >= 0 ? 'positive' : 'negative'}`}>
                            {DataProcessor.formatCurrency(metrics.avgChange)}
                        </span>
                    </div>
                    <div className="metric">
                        <span className="metric-label">Gainers:</span>
                        <span className="metric-value positive">{metrics.gainers}</span>
                    </div>
                    <div className="metric">
                        <span className="metric-label">Losers:</span>
                        <span className="metric-value negative">{metrics.losers}</span>
                    </div>
                </div>

                {/* Error Display */}
                {error && (
                    <div className="error-message">
                        <p>{error}</p>
                        <button onClick={loadPopularStocks}>Try Again</button>
                    </div>
                )}

                {/* Loading State */}
                {loading && (
                    <div className="loading-container">
                        <div className="loading-spinner"></div>
                        <p>Loading stock data...</p>
                    </div>
                )}

                {/* Stock List */}
                {!loading && !error && (
                    <div className="stock-grid">
                        {filteredStocks.length > 0 ? (
                            filteredStocks.map(stock => (
                                <StockCard 
                                    key={stock.symbol} 
                                    stock={stock}
                                    onClick={handleStockClick}
                                />
                            ))
                        ) : (
                            <div className="no-results">
                                <p>No stocks match your criteria.</p>
                                <p>Try adjusting your filters or search terms.</p>
                            </div>
                        )}
                    </div>
                )}

                {/* Stock Detail Modal */}
                {selectedStock && (
                    <div className="stock-modal-overlay" onClick={() => setSelectedStock(null)}>
                        <div className="stock-modal" onClick={(e) => e.stopPropagation()}>
                            <div className="modal-header">
                                <h3>{selectedStock.symbol} - {selectedStock.name}</h3>
                                <button 
                                    className="close-button"
                                    onClick={() => setSelectedStock(null)}
                                >
                                    ×
                                </button>
                            </div>
                            <div className="modal-content">
                                <StockCard stock={selectedStock} />
                                <div className="additional-info">
                                    <h4>Additional Information</h4>
                                    <p><strong>Sector:</strong> {selectedStock.sector || 'N/A'}</p>
                                    <p><strong>Industry:</strong> {selectedStock.industry || 'N/A'}</p>
                                    <p><strong>EPS:</strong> {selectedStock.eps ? `$${selectedStock.eps.toFixed(2)}` : 'N/A'}</p>
                                    <p><strong>Dividend:</strong> {selectedStock.dividend ? `${selectedStock.dividend.toFixed(2)}%` : 'N/A'}</p>
                                    <p><strong>Last Updated:</strong> {selectedStock.lastUpdate.toLocaleString()}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default StockList;