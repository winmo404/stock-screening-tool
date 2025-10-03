import React from 'react';

const StockList: React.FC = () => {
    return (
        <div className="stock-list-container">
            <div className="stock-list-content">
                <div className="list-header">
                    <div className="list-title">
                        <h2>Stock Screening Results</h2>
                        <p>Loading stock data...</p>
                    </div>
                </div>
                
                <div className="loading-container">
                    <div className="loading-spinner"></div>
                    <p>Setting up stock screening tool...</p>
                </div>
            </div>
        </div>
    );
};

export default StockList;