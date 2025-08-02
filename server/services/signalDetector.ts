import { storage } from '../storage';
import type { InsertSignal, ForexData, EmaSettings } from '@shared/schema';

export class SignalDetector {
  private previousEmaState: Map<string, { fast: number; slow: number }> = new Map();

  async detectSignals(forexData: ForexData, emaSettings?: EmaSettings) {
    try {
      const settings = emaSettings || await storage.getEmaSettings() || {
        fastPeriod: 25,
        slowPeriod: 100,
        shift: -5
      };

      // Get historical data for EMA calculation
      const historicalData = await storage.getForexDataHistory(
        forexData.pair, 
        forexData.timeframe, 
        Math.max(settings.slowPeriod, 200)
      );

      if (historicalData.length < settings.slowPeriod) {
        console.log(`Insufficient data for signal detection on ${forexData.pair}`);
        return null;
      }

      // Calculate current EMAs
      const prices = historicalData.map(d => parseFloat(d.price));
      const currentFastEMA = this.calculateEMA(prices, settings.fastPeriod);
      const currentSlowEMA = this.calculateEMA(prices, settings.slowPeriod);

      if (currentFastEMA.length < 2 || currentSlowEMA.length < 2) {
        return null;
      }

      // Get current and previous EMA values
      const fastCurrent = currentFastEMA[currentFastEMA.length - 1];
      const fastPrevious = currentFastEMA[currentFastEMA.length - 2];
      const slowCurrent = currentSlowEMA[currentSlowEMA.length - 1];
      const slowPrevious = currentSlowEMA[currentSlowEMA.length - 2];

      // Store current state
      const stateKey = `${forexData.pair}_${forexData.timeframe}`;
      this.previousEmaState.set(stateKey, { fast: fastCurrent, slow: slowCurrent });

      let signal: InsertSignal | null = null;

      // Detect BUY signal: Fast EMA crosses above Slow EMA
      if (fastCurrent > slowCurrent && fastPrevious <= slowPrevious) {
        signal = this.createSignal(
          forexData, 
          'BUY', 
          fastCurrent, 
          slowCurrent, 
          settings.shift
        );
      }
      // Detect SELL signal: Fast EMA crosses below Slow EMA
      else if (fastCurrent < slowCurrent && fastPrevious >= slowPrevious) {
        signal = this.createSignal(
          forexData, 
          'SELL', 
          fastCurrent, 
          slowCurrent, 
          settings.shift
        );
      }

      if (signal) {
        console.log(`New ${signal.type} signal detected for ${signal.pair} at ${signal.entryPrice}`);
        return await storage.createSignal(signal);
      }

      return null;
    } catch (error) {
      console.error('Error detecting signals:', error);
      return null;
    }
  }

  private createSignal(
    forexData: ForexData, 
    type: 'BUY' | 'SELL', 
    fastEMA: number, 
    slowEMA: number, 
    shift: number
  ): InsertSignal {
    const entryPrice = parseFloat(forexData.price);
    const pipValue = this.getPipValue(forexData.pair);
    
    // Calculate target and stop loss based on standard forex risk management
    const targetPips = 50; // Standard target
    const stopLossPips = 20; // Standard stop loss
    
    let targetPrice: number;
    let stopLoss: number;

    if (type === 'BUY') {
      targetPrice = entryPrice + (targetPips * pipValue);
      stopLoss = entryPrice - (stopLossPips * pipValue);
    } else {
      targetPrice = entryPrice - (targetPips * pipValue);
      stopLoss = entryPrice + (stopLossPips * pipValue);
    }

    return {
      pair: forexData.pair,
      type,
      entryPrice: entryPrice.toString(),
      targetPrice: targetPrice.toString(),
      stopLoss: stopLoss.toString(),
      currentPrice: entryPrice.toString(),
      timeframe: forexData.timeframe,
      ema25: fastEMA.toString(),
      ema100: slowEMA.toString(),
      source: 'MT5',
      isActive: true,
    };
  }

  private getPipValue(pair: string): number {
    // Standard pip values for major pairs
    const pipValues: { [key: string]: number } = {
      'EUR/USD': 0.0001,
      'GBP/USD': 0.0001,
      'AUD/USD': 0.0001,
      'USD/CAD': 0.0001,
      'USD/CHF': 0.0001,
      'USD/JPY': 0.01,
      'EUR/JPY': 0.01,
      'GBP/JPY': 0.01,
    };

    return pipValues[pair] || 0.0001;
  }

  private calculateEMA(data: number[], period: number): number[] {
    const ema = [];
    const multiplier = 2 / (period + 1);
    
    if (data.length < period) {
      return [];
    }
    
    // Start with SMA for first value
    let sma = data.slice(0, period).reduce((sum, price) => sum + price, 0) / period;
    ema.push(sma);
    
    // Calculate EMA for remaining values
    for (let i = period; i < data.length; i++) {
      const emaValue = (data[i] * multiplier) + (ema[ema.length - 1] * (1 - multiplier));
      ema.push(emaValue);
    }
    
    return ema;
  }

  async checkForExits() {
    try {
      const activeSignals = await storage.getActiveSignals();
      
      for (const signal of activeSignals) {
        const latestData = await storage.getLatestForexData(signal.pair, signal.timeframe);
        if (!latestData) continue;

        const currentPrice = parseFloat(latestData.price);
        const entryPrice = parseFloat(signal.entryPrice);
        const targetPrice = parseFloat(signal.targetPrice || '0');
        const stopLoss = parseFloat(signal.stopLoss || '0');

        let shouldClose = false;
        let result: 'WIN' | 'LOSS' = 'WIN';
        let pips = 0;

        if (signal.type === 'BUY') {
          if (currentPrice >= targetPrice) {
            shouldClose = true;
            result = 'WIN';
            pips = (currentPrice - entryPrice) / this.getPipValue(signal.pair);
          } else if (currentPrice <= stopLoss) {
            shouldClose = true;
            result = 'LOSS';
            pips = (currentPrice - entryPrice) / this.getPipValue(signal.pair);
          }
        } else { // SELL
          if (currentPrice <= targetPrice) {
            shouldClose = true;
            result = 'WIN';
            pips = (entryPrice - currentPrice) / this.getPipValue(signal.pair);
          } else if (currentPrice >= stopLoss) {
            shouldClose = true;
            result = 'LOSS';
            pips = (entryPrice - currentPrice) / this.getPipValue(signal.pair);
          }
        }

        if (shouldClose) {
          const pnl = pips * 10; // Assume $10 per pip
          await storage.closeSignal(
            signal.id, 
            currentPrice.toString(), 
            result, 
            pips.toString(), 
            pnl.toString()
          );
          
          console.log(`Signal ${signal.id} closed: ${result} with ${pips} pips`);
        }
      }
    } catch (error) {
      console.error('Error checking for exits:', error);
    }
  }
}

export const signalDetector = new SignalDetector();
