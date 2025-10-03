import React from 'react';
import { 
    LineChart, 
    Line, 
    XAxis, 
    YAxis, 
    ResponsiveContainer, 
    Tooltip,
    Area,
    AreaChart
} from 'recharts';
import { PricePoint, Stock } from '../types/stock';
import { ChartDataGenerator } from '../services/chartDataGenerator';

interface StockChartProps {
    stock: Stock;
    height?: number;
    showAxes?: boolean;
    showTooltip?: boolean;
    chartType?: 'line' | 'area';
    days?: number;
}

const StockChart: React.FC<StockChartProps> = ({ 
    stock, 
    height = 100, 
    showAxes = false, 
    showTooltip = true,
    chartType = 'area',
    days = 7
}) => {
    // Generate or use existing price history
    const priceHistory = stock.priceHistory || ChartDataGenerator.generatePriceHistory(stock, days);
    
    // Prepare data for chart
    const chartData = priceHistory.map(point => ({
        date: point.date,
        price: point.price,
        volume: point.volume,
        displayDate: new Date(point.date).toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric' 
        })
    }));
    
    // Determine chart color based on overall trend
    const firstPrice = chartData[0]?.price || stock.price;
    const lastPrice = chartData[chartData.length - 1]?.price || stock.price;
    const isPositive = lastPrice >= firstPrice;
    const chartColor = isPositive ? '#22c55e' : '#ef4444';
    const fillColor = isPositive ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)';
    
    // Custom tooltip
    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            const data = payload[0].payload;
            return (
                <div className="chart-tooltip">
                    <p className="tooltip-date">{data.displayDate}</p>
                    <p className="tooltip-price">${data.price.toFixed(2)}</p>
                    <p className="tooltip-volume">Vol: {data.volume.toLocaleString()}</p>
                </div>
            );
        }
        return null;
    };
    
    const commonProps = {
        data: chartData,
        margin: { top: 5, right: 5, left: 5, bottom: 5 }
    };
    
    return (
        <div className="stock-chart-container">
            <ResponsiveContainer width="100%" height={height}>
                {chartType === 'area' ? (
                    <AreaChart {...commonProps}>
                        {showAxes && (
                            <>
                                <XAxis 
                                    dataKey="displayDate" 
                                    tick={{ fontSize: 10 }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <YAxis 
                                    domain={['dataMin - 1', 'dataMax + 1']}
                                    tick={{ fontSize: 10 }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                            </>
                        )}
                        {showTooltip && <Tooltip content={<CustomTooltip />} />}
                        <Area
                            type="monotone"
                            dataKey="price"
                            stroke={chartColor}
                            fill={fillColor}
                            strokeWidth={2}
                            dot={false}
                            activeDot={{ r: 3, fill: chartColor }}
                        />
                    </AreaChart>
                ) : (
                    <LineChart {...commonProps}>
                        {showAxes && (
                            <>
                                <XAxis 
                                    dataKey="displayDate" 
                                    tick={{ fontSize: 10 }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <YAxis 
                                    domain={['dataMin - 1', 'dataMax + 1']}
                                    tick={{ fontSize: 10 }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                            </>
                        )}
                        {showTooltip && <Tooltip content={<CustomTooltip />} />}
                        <Line
                            type="monotone"
                            dataKey="price"
                            stroke={chartColor}
                            strokeWidth={2}
                            dot={false}
                            activeDot={{ r: 3, fill: chartColor }}
                        />
                    </LineChart>
                )}
            </ResponsiveContainer>
            
            {/* Chart summary */}
            <div className="chart-summary">
                <span className={`trend-indicator ${isPositive ? 'positive' : 'negative'}`}>
                    {isPositive ? '↗' : '↘'} {days}D
                </span>
                <span className="price-range">
                    ${Math.min(...chartData.map(d => d.price)).toFixed(2)} - 
                    ${Math.max(...chartData.map(d => d.price)).toFixed(2)}
                </span>
            </div>
        </div>
    );
};

export default StockChart;