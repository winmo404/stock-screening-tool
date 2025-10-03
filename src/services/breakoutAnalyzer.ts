import { Stock } from '../types/stock';

export interface BreakoutSignal {
  type: 'resistance' | 'support' | 'volume' | 'consolidation' | 'momentum';
  strength: 'weak' | 'moderate' | 'strong';
  description: string;
  score: number; // 1-25 points per signal
}

export interface BreakoutAnalysis {
  symbol: string;
  breakoutScore: number; // 0-100
  signals: BreakoutSignal[];
  recommendation: 'watch' | 'ready' | 'breaking_out';
  timeframe: string;
  riskLevel: 'low' | 'medium' | 'high';
}

export interface StockWithBreakout extends Stock {
  breakout: BreakoutAnalysis;
}

class BreakoutAnalyzer {
  
  // Main analysis function
  analyzeBreakout(stock: Stock): BreakoutAnalysis {
    const signals: BreakoutSignal[] = [];
    let totalScore = 0;

    // 1. Price Near Resistance Analysis
    const resistanceSignal = this.analyzeResistanceBreakout(stock);
    if (resistanceSignal) {
      signals.push(resistanceSignal);
      totalScore += resistanceSignal.score;
    }

    // 2. Volume Surge Analysis
    const volumeSignal = this.analyzeVolumeBreakout(stock);
    if (volumeSignal) {
      signals.push(volumeSignal);
      totalScore += volumeSignal.score;
    }

    // 3. Consolidation Pattern Analysis
    const consolidationSignal = this.analyzeConsolidationBreakout(stock);
    if (consolidationSignal) {
      signals.push(consolidationSignal);
      totalScore += consolidationSignal.score;
    }

    // 4. Momentum Analysis
    const momentumSignal = this.analyzeMomentumBreakout(stock);
    if (momentumSignal) {
      signals.push(momentumSignal);
      totalScore += momentumSignal.score;
    }

    // 5. Moving Average Analysis
    const maSignal = this.analyzeMovingAverageBreakout(stock);
    if (maSignal) {
      signals.push(maSignal);
      totalScore += maSignal.score;
    }

    const breakoutScore = Math.min(100, totalScore);
    const recommendation = this.getRecommendation(breakoutScore, signals);
    const riskLevel = this.assessRiskLevel(stock, signals);

    return {
      symbol: stock.symbol,
      breakoutScore,
      signals,
      recommendation,
      timeframe: this.getTimeframe(recommendation),
      riskLevel
    };
  }

  // Analyze if price is near resistance levels
  private analyzeResistanceBreakout(stock: Stock): BreakoutSignal | null {
    const { price, high, low } = stock;
    const dailyRange = high - low;
    
    if (dailyRange === 0) return null; // No range data
    
    const distanceFromHigh = high - price;
    const proximityToHigh = 1 - (distanceFromHigh / dailyRange);

    if (proximityToHigh > 0.85) { // Within 15% of daily high
      const strength = proximityToHigh > 0.95 ? 'strong' : proximityToHigh > 0.90 ? 'moderate' : 'weak';
      return {
        type: 'resistance',
        strength,
        description: `Price at ${(proximityToHigh * 100).toFixed(1)}% of daily high ($${high.toFixed(2)})`,
        score: Math.round(proximityToHigh * 20) // Max 20 points
      };
    }
    return null;
  }

  // Analyze volume for breakout signals
  private analyzeVolumeBreakout(stock: Stock): BreakoutSignal | null {
    const { volume, symbol } = stock;
    const avgVolume = this.estimateAverageVolume(symbol);
    const volumeRatio = volume / avgVolume;

    if (volumeRatio > 1.5) { // Volume 50% above average
      const strength = volumeRatio > 2.5 ? 'strong' : volumeRatio > 2.0 ? 'moderate' : 'weak';
      return {
        type: 'volume',
        strength,
        description: `Volume ${(volumeRatio * 100 - 100).toFixed(0)}% above average (${this.formatVolume(volume)})`,
        score: Math.min(25, Math.round(volumeRatio * 8)) // Max 25 points
      };
    }
    return null;
  }

  // Analyze consolidation patterns
  private analyzeConsolidationBreakout(stock: Stock): BreakoutSignal | null {
    const { price, high, low } = stock;
    const consolidationRange = high - low;
    
    if (consolidationRange === 0) return null;
    
    const pricePosition = (price - low) / consolidationRange;
    const rangePercent = (consolidationRange / price) * 100;

    // Look for tight consolidation (small range relative to price)
    if (rangePercent < 4 && pricePosition > 0.6) { // Tight range, price in upper 40%
      const strength = rangePercent < 2 ? 'strong' : rangePercent < 3 ? 'moderate' : 'weak';
      return {
        type: 'consolidation',
        strength,
        description: `Tight consolidation: ${rangePercent.toFixed(1)}% range, price near top`,
        score: Math.round((4 - rangePercent) * 6) // Max 24 points
      };
    }
    return null;
  }

  // Analyze momentum indicators
  private analyzeMomentumBreakout(stock: Stock): BreakoutSignal | null {
    const { changePercent } = stock;
    
    if (changePercent > 1.5) { // Positive momentum above 1.5%
      const strength = changePercent > 4 ? 'strong' : changePercent > 2.5 ? 'moderate' : 'weak';
      return {
        type: 'momentum',
        strength,
        description: `Strong upward momentum: +${changePercent.toFixed(1)}%`,
        score: Math.min(20, Math.round(changePercent * 4)) // Max 20 points
      };
    }
    return null;
  }

  // Analyze moving average breakouts
  private analyzeMovingAverageBreakout(stock: Stock): BreakoutSignal | null {
    const { price, symbol } = stock;
    
    // Estimate moving averages based on current price patterns
    const ma20 = this.estimateMovingAverage(symbol, price, 20);
    const ma50 = this.estimateMovingAverage(symbol, price, 50);
    
    const aboveMA20 = price > ma20;
    const aboveMA50 = price > ma50;
    const ma20AboveMA50 = ma20 > ma50;

    if (aboveMA20 && aboveMA50 && ma20AboveMA50) {
      const priceAboveMA20Pct = ((price - ma20) / ma20) * 100;
      const strength = priceAboveMA20Pct > 3 ? 'strong' : priceAboveMA20Pct > 1.5 ? 'moderate' : 'weak';
      
      return {
        type: 'momentum',
        strength,
        description: `Above key MAs: ${priceAboveMA20Pct.toFixed(1)}% above MA20`,
        score: 15
      };
    }
    return null;
  }

  // Get breakout recommendation based on score and signals
  private getRecommendation(score: number, signals: BreakoutSignal[]): 'watch' | 'ready' | 'breaking_out' {
    const strongSignals = signals.filter(s => s.strength === 'strong').length;
    const moderateSignals = signals.filter(s => s.strength === 'moderate').length;
    
    if (score >= 65 || strongSignals >= 2) {
      return 'breaking_out';
    } else if (score >= 35 || strongSignals >= 1 || moderateSignals >= 2) {
      return 'ready';
    } else {
      return 'watch';
    }
  }

  // Assess risk level
  private assessRiskLevel(stock: Stock, signals: BreakoutSignal[]): 'low' | 'medium' | 'high' {
    const { changePercent, volume } = stock;
    const avgVolume = this.estimateAverageVolume(stock.symbol);
    const volumeRatio = volume / avgVolume;
    
    // High volatility and low volume = high risk
    if (Math.abs(changePercent) > 5 && volumeRatio < 1.2) {
      return 'high';
    }
    
    // Strong signals with good volume = low risk
    if (signals.length >= 3 && volumeRatio > 1.5) {
      return 'low';
    }
    
    return 'medium';
  }

  // Get timeframe based on recommendation
  private getTimeframe(recommendation: 'watch' | 'ready' | 'breaking_out'): string {
    switch (recommendation) {
      case 'breaking_out': return '1-2 days';
      case 'ready': return '2-5 days';
      case 'watch': return '1-2 weeks';
      default: return '1 week';
    }
  }

  // Helper function to estimate average volume
  private estimateAverageVolume(symbol: string): number {
    const volumeEstimates: { [key: string]: number } = {
      'AAPL': 55000000,
      'GOOGL': 25000000,
      'MSFT': 20000000,
      'TSLA': 75000000,
      'AMZN': 35000000,
      'META': 15000000,
      'NVDA': 45000000,
      'NFLX': 8000000,
      'ORCL': 18000000,
      'CRM': 7000000,
      'ADBE': 3000000,
      'INTC': 30000000,
      'AMD': 40000000,
      'PYPL': 12000000,
      'UBER': 25000000,
      'SPOT': 2000000
    };
    return volumeEstimates[symbol] || 20000000; // Default 20M
  }

  // Helper function to estimate moving averages
  private estimateMovingAverage(symbol: string, currentPrice: number, period: number): number {
    // Simulate moving average based on current market conditions
    // In real implementation, this would use historical data
    const volatilityFactors: { [key: string]: number } = {
      'AAPL': 0.02, 'GOOGL': 0.025, 'MSFT': 0.018, 'TSLA': 0.045,
      'AMZN': 0.03, 'META': 0.035, 'NVDA': 0.04, 'NFLX': 0.03
    };
    
    const volatility = volatilityFactors[symbol] || 0.025;
    const periodFactor = period === 20 ? 0.97 : 0.94; // MA20 closer to current price
    const randomVariation = (Math.random() - 0.5) * volatility;
    
    return currentPrice * (periodFactor + randomVariation);
  }

  // Helper function to format volume
  private formatVolume(volume: number): string {
    if (volume >= 1e9) return `${(volume / 1e9).toFixed(1)}B`;
    if (volume >= 1e6) return `${(volume / 1e6).toFixed(1)}M`;
    if (volume >= 1e3) return `${(volume / 1e3).toFixed(1)}K`;
    return volume.toLocaleString();
  }

  // Batch analyze multiple stocks
  analyzeStocksForBreakouts(stocks: Stock[]): StockWithBreakout[] {
    return stocks.map(stock => ({
      ...stock,
      breakout: this.analyzeBreakout(stock)
    })).sort((a, b) => b.breakout.breakoutScore - a.breakout.breakoutScore);
  }

  // Filter stocks by breakout criteria
  filterByBreakoutScore(stocks: StockWithBreakout[], minScore: number): StockWithBreakout[] {
    return stocks.filter(stock => stock.breakout.breakoutScore >= minScore);
  }

  // Filter by recommendation type
  filterByRecommendation(stocks: StockWithBreakout[], recommendation: 'watch' | 'ready' | 'breaking_out'): StockWithBreakout[] {
    return stocks.filter(stock => stock.breakout.recommendation === recommendation);
  }

  // Get breakout candidates (ready + breaking_out)
  getBreakoutCandidates(stocks: StockWithBreakout[]): StockWithBreakout[] {
    return stocks.filter(stock => 
      stock.breakout.recommendation === 'ready' || 
      stock.breakout.recommendation === 'breaking_out'
    );
  }
}

export default new BreakoutAnalyzer();