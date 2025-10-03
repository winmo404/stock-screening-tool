import React, { useState, useCallback } from 'react';
import { StockFilterCriteria } from '../types/stock';

interface ScreeningFiltersProps {
    onFilterChange: (filters: StockFilterCriteria) => void;
    onSearch: (query: string) => void;
}

const ScreeningFilters: React.FC<ScreeningFiltersProps> = ({ onFilterChange, onSearch }) => {
    const [filters, setFilters] = useState<StockFilterCriteria>({
        sortBy: 'changePercent',
        sortDirection: 'desc'
    });
    const [searchQuery, setSearchQuery] = useState('');

    const updateFilter = useCallback((key: keyof StockFilterCriteria, value: any) => {
        const newFilters = { ...filters, [key]: value };
        setFilters(newFilters);
        onFilterChange(newFilters);
    }, [filters, onFilterChange]);

    const handleSearch = useCallback((e: React.FormEvent) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            onSearch(searchQuery.trim());
        }
    }, [searchQuery, onSearch]);

    const sectors = ['Technology', 'Healthcare', 'Finance', 'Energy', 'Consumer'];

    return (
        <div className="screening-filters">
            <h2>Stock Screener</h2>
            
            {/* Search */}
            <div className="filter-section">
                <form onSubmit={handleSearch} className="search-form">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search stocks by symbol (e.g., AAPL, MSFT)"
                        className="search-input"
                    />
                    <button type="submit" className="search-button">Search</button>
                </form>
            </div>

            {/* Price Range */}
            <div className="filter-section">
                <h3>Price Range</h3>
                <div className="range-inputs">
                    <input
                        type="number"
                        placeholder="Min Price"
                        value={filters.minPrice || ''}
                        onChange={(e) => updateFilter('minPrice', e.target.value ? Number(e.target.value) : undefined)}
                        className="filter-input"
                    />
                    <span>to</span>
                    <input
                        type="number"
                        placeholder="Max Price"
                        value={filters.maxPrice || ''}
                        onChange={(e) => updateFilter('maxPrice', e.target.value ? Number(e.target.value) : undefined)}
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
                        placeholder="Min Volume"
                        value={filters.minVolume || ''}
                        onChange={(e) => updateFilter('minVolume', e.target.value ? Number(e.target.value) : undefined)}
                        className="filter-input"
                    />
                    <span>to</span>
                    <input
                        type="number"
                        placeholder="Max Volume"
                        value={filters.maxVolume || ''}
                        onChange={(e) => updateFilter('maxVolume', e.target.value ? Number(e.target.value) : undefined)}
                        className="filter-input"
                    />
                </div>
            </div>

            {/* Market Cap Range */}
            <div className="filter-section">
                <h3>Market Cap</h3>
                <div className="market-cap-buttons">
                    <button 
                        className={`cap-button ${!filters.minMarketCap && !filters.maxMarketCap ? 'active' : ''}`}
                        onClick={() => {
                            updateFilter('minMarketCap', undefined);
                            updateFilter('maxMarketCap', undefined);
                        }}
                    >
                        All
                    </button>
                    <button 
                        className={`cap-button ${filters.minMarketCap === 0 && filters.maxMarketCap === 2e9 ? 'active' : ''}`}
                        onClick={() => {
                            updateFilter('minMarketCap', 0);
                            updateFilter('maxMarketCap', 2e9);
                        }}
                    >
                        Small Cap (&lt;$2B)
                    </button>
                    <button 
                        className={`cap-button ${filters.minMarketCap === 2e9 && filters.maxMarketCap === 10e9 ? 'active' : ''}`}
                        onClick={() => {
                            updateFilter('minMarketCap', 2e9);
                            updateFilter('maxMarketCap', 10e9);
                        }}
                    >
                        Mid Cap ($2B-$10B)
                    </button>
                    <button 
                        className={`cap-button ${filters.minMarketCap === 10e9 && !filters.maxMarketCap ? 'active' : ''}`}
                        onClick={() => {
                            updateFilter('minMarketCap', 10e9);
                            updateFilter('maxMarketCap', undefined);
                        }}
                    >
                        Large Cap (&gt;$10B)
                    </button>
                </div>
            </div>

            {/* P/E Ratio */}
            <div className="filter-section">
                <h3>P/E Ratio</h3>
                <div className="range-inputs">
                    <input
                        type="number"
                        placeholder="Min P/E"
                        value={filters.minPE || ''}
                        onChange={(e) => updateFilter('minPE', e.target.value ? Number(e.target.value) : undefined)}
                        className="filter-input"
                    />
                    <span>to</span>
                    <input
                        type="number"
                        placeholder="Max P/E"
                        value={filters.maxPE || ''}
                        onChange={(e) => updateFilter('maxPE', e.target.value ? Number(e.target.value) : undefined)}
                        className="filter-input"
                    />
                </div>
            </div>

            {/* Sectors */}
            <div className="filter-section">
                <h3>Sectors</h3>
                <div className="sector-checkboxes">
                    {sectors.map(sector => (
                        <label key={sector} className="checkbox-label">
                            <input
                                type="checkbox"
                                checked={filters.sectors?.includes(sector) || false}
                                onChange={(e) => {
                                    const currentSectors = filters.sectors || [];
                                    if (e.target.checked) {
                                        updateFilter('sectors', [...currentSectors, sector]);
                                    } else {
                                        updateFilter('sectors', currentSectors.filter(s => s !== sector));
                                    }
                                }}
                            />
                            {sector}
                        </label>
                    ))}
                </div>
            </div>

            {/* Sort Options */}
            <div className="filter-section">
                <h3>Sort By</h3>
                <select 
                    value={filters.sortBy || 'changePercent'}
                    onChange={(e) => updateFilter('sortBy', e.target.value)}
                    className="sort-select"
                >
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

            {/* Clear Filters */}
            <div className="filter-section">
                <button 
                    className="clear-button"
                    onClick={() => {
                        const clearedFilters = { sortBy: 'changePercent', sortDirection: 'desc' } as StockFilterCriteria;
                        setFilters(clearedFilters);
                        onFilterChange(clearedFilters);
                    }}
                >
                    Clear All Filters
                </button>
            </div>
        </div>
    );
};

export default ScreeningFilters;