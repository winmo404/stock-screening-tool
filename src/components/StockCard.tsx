import React from 'react';
import { Stock } from '../types/stock';
import { DataProcessor } from '../services/dataProcessor';
import StockChart from './StockChart';

interface StockCardProps {
    stock: Stock;
    onClick?: (stock: Stock) => void;
}

const StockCard: React.FC<StockCardProps> = ({ stock, onClick }) => {
    const changeClass = stock.change >= 0 ? 'positive' : 'negative';
    
    return (
        <div 
            className={`stock-card ${onClick ? 'clickable' : ''}`}
            onClick={() => onClick && onClick(stock)}
        >
            <div className="stock-header">
                <h3 className="stock-symbol">{stock.symbol}</h3>
                <span className="stock-name">{stock.name}</span>
            </div>
            
            <div className="stock-price">
                <span className="price">{DataProcessor.formatCurrency(stock.price)}</span>
                <span className={`change ${changeClass}`}>
                    {DataProcessor.formatPercentage(stock.changePercent)}
                </span>
            </div>
            
            <div className="stock-details">
                <div className="detail-row">
                    <span className="label">Change:</span>
                    <span className={`value ${changeClass}`}>
                        {stock.change >= 0 ? '+' : ''}{DataProcessor.formatCurrency(stock.change)}
                    </span>
                </div>
                
                <div className="detail-row">
                    <span className="label">Volume:</span>
                    <span className="value">{DataProcessor.formatVolume(stock.volume)}</span>
                </div>
                
                <div className="detail-row">
                    <span className="label">Market Cap:</span>
                    <span className="value">{DataProcessor.formatCurrency(stock.marketCap)}</span>
                </div>
                
                {stock.peRatio && (
                    <div className="detail-row">
                        <span className="label">P/E Ratio:</span>
                        <span className="value">{stock.peRatio.toFixed(2)}</span>
                    </div>
                )}
                
                {stock.sector && (
                    <div className="detail-row">
                        <span className="label">Sector:</span>
                        <span className="value">{stock.sector}</span>
                    </div>
                )}
            </div>
            
            {/* Price Chart */}
            <div className="stock-chart">
                <StockChart 
                    stock={stock} 
                    height={120} 
                    showAxes={false}
                    showTooltip={true}
                    chartType="area"
                    days={7}
                />
            </div>
            
            <div className="stock-range">
                <div className="range-bar">
                    <div className="range-track">
                        <div 
                            className="range-current" 
                            style={{ 
                                left: `${((stock.price - stock.low) / (stock.high - stock.low)) * 100}%` 
                            }}
                        />
                    </div>
                    <div className="range-labels">
                        <span className="low">{DataProcessor.formatCurrency(stock.low)}</span>
                        <span className="high">{DataProcessor.formatCurrency(stock.high)}</span>
                    </div>
                </div>
            </div>
            
            <div className="stock-timestamp">
                Last updated: {stock.lastUpdate.toLocaleTimeString()}
            </div>
        </div>
    );
};

export default StockCard;