import axios from 'axios';
import { storage } from '../storage';
import type { InsertForexData } from '@shared/schema';

export class ForexDataService {
  private apiKey: string;
  private baseUrl = 'https://www.alphavantage.co/query';
  
  constructor() {
    this.apiKey = process.env.ALPHA_VANTAGE_API_KEY || '';
  }

  async fetchForexData(fromSymbol: string, toSymbol: string, interval = '15min') {
    try {
      const response = await axios.get(this.baseUrl, {
        params: {
          function: 'FX_INTRADAY',
          from_symbol: fromSymbol,
          to_symbol: toSymbol,
          interval: interval,
          apikey: this.apiKey,
          outputsize: 'compact'
        }
      });

      const timeSeries = response.data[`Time Series FX (${interval})`];
      if (!timeSeries) {
        throw new Error('No forex data received from API');
      }

      return this.processForexData(timeSeries, `${fromSymbol}/${toSymbol}`, interval);
    } catch (error) {
      console.error('Error fetching forex data:', error);
      throw error;
    }
  }

  private processForexData(timeSeries: any, pair: string, timeframe: string) {
    const processedData = [];
    
    for (const [timestamp, data] of Object.entries(timeSeries)) {
      const forexData: InsertForexData = {
        pair,
        price: data['4. close'],
        timeframe,
        timestamp: new Date(timestamp),
        high: data['2. high'],
        low: data['3. low'],
        open: data['1. open'],
        close: data['4. close'],
        volume: parseInt(data['5. volume'] || '0'),
        source: 'API'
      };
      
      processedData.push(forexData);
    }

    return processedData.sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
  }

  async storeForexData(data: InsertForexData[]) {
    const results = [];
    for (const item of data) {
      try {
        const stored = await storage.createForexData(item);
        results.push(stored);
      } catch (error) {
        console.error('Error storing forex data:', error);
      }
    }
    return results;
  }

  calculateEMA(data: number[], period: number): number[] {
    const ema = [];
    const multiplier = 2 / (period + 1);
    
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

  async updateEMAValues(pair: string, timeframe: string) {
    try {
      const historicalData = await storage.getForexDataHistory(pair, timeframe, 200);
      if (historicalData.length < 100) {
        console.log('Insufficient data for EMA calculation');
        return;
      }

      const prices = historicalData.reverse().map(d => parseFloat(d.price));
      const ema25 = this.calculateEMA(prices, 25);
      const ema100 = this.calculateEMA(prices, 100);

      // Update the latest data points with EMA values
      for (let i = 0; i < Math.min(ema25.length, ema100.length); i++) {
        if (historicalData[i + 100 - 1]) {
          // Update forex data with EMA values (implementation would depend on your update method)
          console.log(`EMA25: ${ema25[i]}, EMA100: ${ema100[i]} for ${pair} at index ${i}`);
        }
      }

    } catch (error) {
      console.error('Error updating EMA values:', error);
    }
  }
}

export const forexDataService = new ForexDataService();
