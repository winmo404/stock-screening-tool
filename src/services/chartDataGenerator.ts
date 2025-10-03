import { PricePoint, Stock } from '../types/stock';

export class ChartDataGenerator {
    /**
     * Generate mock historical price data for a stock
     * Creates 30 days of historical data with realistic price movements
     */
    public static generatePriceHistory(stock: Stock, days: number = 30): PricePoint[] {
        const history: PricePoint[] = [];
        const currentDate = new Date();
        const currentPrice = stock.price;
        
        // Calculate starting price (30 days ago)
        const totalChangePercent = stock.changePercent;
        const startingPrice = currentPrice / (1 + (totalChangePercent / 100));
        
        let price = startingPrice;
        
        for (let i = days - 1; i >= 0; i--) {
            const date = new Date(currentDate);
            date.setDate(date.getDate() - i);
            
            // Generate realistic daily price movement (-3% to +3%)
            const dailyChangePercent = (Math.random() - 0.5) * 6; // -3% to +3%
            const dailyChange = price * (dailyChangePercent / 100);
            
            // Ensure we end up at the current price on the last day
            if (i === 0) {
                price = currentPrice;
            } else {
                price += dailyChange;
            }
            
            // Generate high/low/open/close for the day
            const volatility = 0.02; // 2% intraday volatility
            const dayHigh = price * (1 + Math.random() * volatility);
            const dayLow = price * (1 - Math.random() * volatility);
            const open = price * (1 + (Math.random() - 0.5) * volatility * 0.5);
            const close = price;
            
            // Generate volume (vary around current volume)
            const volumeVariation = 0.5; // 50% variation
            const dayVolume = Math.floor(
                stock.volume * (0.5 + Math.random() * volumeVariation)
            );
            
            history.push({
                date: date.toISOString().split('T')[0],
                price: Number(close.toFixed(2)),
                volume: dayVolume,
                high: Number(dayHigh.toFixed(2)),
                low: Number(dayLow.toFixed(2)),
                open: Number(open.toFixed(2)),
                close: Number(close.toFixed(2))
            });
        }
        
        return history;
    }
    
    /**
     * Generate simplified price data for mini charts (7 days)
     */
    public static generateMiniChartData(stock: Stock): PricePoint[] {
        return this.generatePriceHistory(stock, 7);
    }
    
    /**
     * Attach price history to a stock object
     */
    public static enrichStockWithHistory(stock: Stock): Stock {
        return {
            ...stock,
            priceHistory: this.generatePriceHistory(stock)
        };
    }
    
    /**
     * Generate trend data for sparkline charts (just price points)
     */
    public static generateTrendData(stock: Stock, points: number = 20): number[] {
        const history = this.generatePriceHistory(stock, points);
        return history.map(point => point.price);
    }
}