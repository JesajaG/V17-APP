import axios from 'axios';

export interface CandlestickData {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MarketDataResponse {
  symbol: string;
  data: CandlestickData[];
  timeframe: string;
  lastUpdate: number;
}

class MarketDataService {
  private alphaVantageKey: string;
  private fcsKey: string;
  private polygonKey: string;
  private cache: Map<string, { data: MarketDataResponse; expiry: number }> = new Map();
  private readonly CACHE_DURATION = 30000; // 30 seconds cache

  constructor() {
    this.alphaVantageKey = process.env.ALPHA_VANTAGE_API_KEY || '';
    this.fcsKey = process.env.FCS_API_KEY || '';
    this.polygonKey = process.env.POLYGON_API_KEY || '';
  }

  private getCacheKey(symbol: string, timeframe: string): string {
    return `${symbol}_${timeframe}`;
  }

  private isValidCache(cacheEntry: { data: MarketDataResponse; expiry: number }): boolean {
    return Date.now() < cacheEntry.expiry;
  }

  async getForexData(symbol: string, timeframe: string = '5min'): Promise<MarketDataResponse> {
    const cacheKey = this.getCacheKey(symbol, timeframe);
    const cachedData = this.cache.get(cacheKey);
    
    if (cachedData && this.isValidCache(cachedData)) {
      return cachedData.data;
    }

    try {
      // Try FCS API first for real-time forex data
      if (this.fcsKey) {
        const fcsData = await this.fetchFCSData(symbol, timeframe);
        if (fcsData) {
          this.cache.set(cacheKey, { data: fcsData, expiry: Date.now() + this.CACHE_DURATION });
          return fcsData;
        }
      }

      // Fallback to Alpha Vantage
      if (this.alphaVantageKey) {
        const alphaData = await this.fetchAlphaVantageForex(symbol, timeframe);
        if (alphaData) {
          this.cache.set(cacheKey, { data: alphaData, expiry: Date.now() + this.CACHE_DURATION });
          return alphaData;
        }
      }

      throw new Error('No valid API keys or data available');
    } catch (error) {
      console.error(`Error fetching forex data for ${symbol}:`, error);
      throw error;
    }
  }

  async getStockData(symbol: string, timeframe: string = '5min'): Promise<MarketDataResponse> {
    const cacheKey = this.getCacheKey(symbol, timeframe);
    const cachedData = this.cache.get(cacheKey);
    
    if (cachedData && this.isValidCache(cachedData)) {
      return cachedData.data;
    }

    try {
      // Use Polygon for stocks
      if (this.polygonKey) {
        const polygonData = await this.fetchPolygonData(symbol, timeframe);
        if (polygonData) {
          this.cache.set(cacheKey, { data: polygonData, expiry: Date.now() + this.CACHE_DURATION });
          return polygonData;
        }
      }

      // Fallback to Alpha Vantage for stocks
      if (this.alphaVantageKey) {
        const alphaData = await this.fetchAlphaVantageStock(symbol, timeframe);
        if (alphaData) {
          this.cache.set(cacheKey, { data: alphaData, expiry: Date.now() + this.CACHE_DURATION });
          return alphaData;
        }
      }

      throw new Error('No valid API keys or data available');
    } catch (error) {
      console.error(`Error fetching stock data for ${symbol}:`, error);
      throw error;
    }
  }

  async getCommodityData(symbol: string, timeframe: string = '5min'): Promise<MarketDataResponse> {
    const cacheKey = this.getCacheKey(symbol, timeframe);
    const cachedData = this.cache.get(cacheKey);
    
    if (cachedData && this.isValidCache(cachedData)) {
      return cachedData.data;
    }

    try {
      // Use Alpha Vantage for commodities
      if (this.alphaVantageKey) {
        const alphaData = await this.fetchAlphaVantageCommodity(symbol, timeframe);
        if (alphaData) {
          this.cache.set(cacheKey, { data: alphaData, expiry: Date.now() + this.CACHE_DURATION });
          return alphaData;
        }
      }

      throw new Error('No valid API keys or data available');
    } catch (error) {
      console.error(`Error fetching commodity data for ${symbol}:`, error);
      throw error;
    }
  }

  private async fetchFCSData(symbol: string, timeframe: string): Promise<MarketDataResponse | null> {
    try {
      const response = await axios.get(`https://fcsapi.com/api-v3/forex/candle`, {
        params: {
          symbol: symbol.replace('/', ''),
          period: this.convertTimeframeToFCS(timeframe),
          access_key: this.fcsKey,
          limit: 100
        },
        timeout: 10000
      });

      if (response.data.status && response.data.response) {
        const candles = response.data.response.map((item: any) => ({
          timestamp: new Date(item.tm).getTime(),
          open: parseFloat(item.o),
          high: parseFloat(item.h),
          low: parseFloat(item.l),
          close: parseFloat(item.c),
          volume: 0 // FCS doesn't provide volume for forex
        }));

        return {
          symbol,
          data: candles.reverse(), // Ensure chronological order
          timeframe,
          lastUpdate: Date.now()
        };
      }
      return null;
    } catch (error) {
      console.error('FCS API error:', error);
      return null;
    }
  }

  private async fetchAlphaVantageForex(symbol: string, timeframe: string): Promise<MarketDataResponse | null> {
    try {
      const [from, to] = symbol.split('/');
      const response = await axios.get(`https://www.alphavantage.co/query`, {
        params: {
          function: 'FX_INTRADAY',
          from_symbol: from,
          to_symbol: to,
          interval: this.convertTimeframeToAlpha(timeframe),
          apikey: this.alphaVantageKey,
          outputsize: 'compact'
        },
        timeout: 10000
      });

      const timeSeriesKey = `Time Series FX (${this.convertTimeframeToAlpha(timeframe)})`;
      const timeSeries = response.data[timeSeriesKey];

      if (timeSeries) {
        const candles = Object.entries(timeSeries).map(([timestamp, data]: [string, any]) => ({
          timestamp: new Date(timestamp).getTime(),
          open: parseFloat(data['1. open']),
          high: parseFloat(data['2. high']),
          low: parseFloat(data['3. low']),
          close: parseFloat(data['4. close']),
          volume: 0
        }));

        return {
          symbol,
          data: candles.reverse(),
          timeframe,
          lastUpdate: Date.now()
        };
      }
      return null;
    } catch (error) {
      console.error('Alpha Vantage Forex API error:', error);
      return null;
    }
  }

  private async fetchAlphaVantageStock(symbol: string, timeframe: string): Promise<MarketDataResponse | null> {
    try {
      const response = await axios.get(`https://www.alphavantage.co/query`, {
        params: {
          function: 'TIME_SERIES_INTRADAY',
          symbol: symbol,
          interval: this.convertTimeframeToAlpha(timeframe),
          apikey: this.alphaVantageKey,
          outputsize: 'compact'
        },
        timeout: 10000
      });

      const timeSeriesKey = `Time Series (${this.convertTimeframeToAlpha(timeframe)})`;
      const timeSeries = response.data[timeSeriesKey];

      if (timeSeries) {
        const candles = Object.entries(timeSeries).map(([timestamp, data]: [string, any]) => ({
          timestamp: new Date(timestamp).getTime(),
          open: parseFloat(data['1. open']),
          high: parseFloat(data['2. high']),
          low: parseFloat(data['3. low']),
          close: parseFloat(data['4. close']),
          volume: parseInt(data['5. volume'])
        }));

        return {
          symbol,
          data: candles.reverse(),
          timeframe,
          lastUpdate: Date.now()
        };
      }
      return null;
    } catch (error) {
      console.error('Alpha Vantage Stock API error:', error);
      return null;
    }
  }

  private async fetchAlphaVantageCommodity(symbol: string, timeframe: string): Promise<MarketDataResponse | null> {
    try {
      let function_name = '';
      switch (symbol.toUpperCase()) {
        case 'GOLD':
        case 'XAU/USD':
          function_name = 'REAL_GDP';
          break;
        case 'SILVER':
        case 'XAG/USD':
          function_name = 'REAL_GDP';
          break;
        case 'OIL':
        case 'WTI':
          function_name = 'WTI';
          break;
        default:
          return null;
      }

      // For commodities, we'll use daily data as intraday is limited
      const response = await axios.get(`https://www.alphavantage.co/query`, {
        params: {
          function: 'TIME_SERIES_DAILY',
          symbol: symbol,
          apikey: this.alphaVantageKey,
          outputsize: 'compact'
        },
        timeout: 10000
      });

      const timeSeries = response.data['Time Series (Daily)'];

      if (timeSeries) {
        const candles = Object.entries(timeSeries).slice(0, 100).map(([timestamp, data]: [string, any]) => ({
          timestamp: new Date(timestamp).getTime(),
          open: parseFloat(data['1. open']),
          high: parseFloat(data['2. high']),
          low: parseFloat(data['3. low']),
          close: parseFloat(data['4. close']),
          volume: parseInt(data['5. volume'] || '0')
        }));

        return {
          symbol,
          data: candles.reverse(),
          timeframe: 'daily',
          lastUpdate: Date.now()
        };
      }
      return null;
    } catch (error) {
      console.error('Alpha Vantage Commodity API error:', error);
      return null;
    }
  }

  private async fetchPolygonData(symbol: string, timeframe: string): Promise<MarketDataResponse | null> {
    try {
      const multiplier = this.getPolygonMultiplier(timeframe);
      const timespan = this.getPolygonTimespan(timeframe);
      const from = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const to = new Date().toISOString().split('T')[0];

      const response = await axios.get(`https://api.polygon.io/v2/aggs/ticker/${symbol}/range/${multiplier}/${timespan}/${from}/${to}`, {
        params: {
          adjusted: 'true',
          sort: 'asc',
          limit: 100,
          apikey: this.polygonKey
        },
        timeout: 10000
      });

      if (response.data.results) {
        const candles = response.data.results.map((item: any) => ({
          timestamp: item.t,
          open: item.o,
          high: item.h,
          low: item.l,
          close: item.c,
          volume: item.v
        }));

        return {
          symbol,
          data: candles,
          timeframe,
          lastUpdate: Date.now()
        };
      }
      return null;
    } catch (error) {
      console.error('Polygon API error:', error);
      return null;
    }
  }

  private convertTimeframeToFCS(timeframe: string): string {
    const mapping: Record<string, string> = {
      '1min': '1m',
      '5min': '5m',
      '15min': '15m',
      '30min': '30m',
      '1h': '1h',
      '4h': '4h',
      '1d': '1d'
    };
    return mapping[timeframe] || '5m';
  }

  private convertTimeframeToAlpha(timeframe: string): string {
    const mapping: Record<string, string> = {
      '1min': '1min',
      '5min': '5min',
      '15min': '15min',
      '30min': '30min',
      '1h': '60min'
    };
    return mapping[timeframe] || '5min';
  }

  private getPolygonMultiplier(timeframe: string): number {
    const mapping: Record<string, number> = {
      '1min': 1,
      '5min': 5,
      '15min': 15,
      '30min': 30,
      '1h': 1,
      '4h': 4,
      '1d': 1
    };
    return mapping[timeframe] || 5;
  }

  private getPolygonTimespan(timeframe: string): string {
    if (timeframe.includes('min')) return 'minute';
    if (timeframe.includes('h')) return 'hour';
    if (timeframe.includes('d')) return 'day';
    return 'minute';
  }

  // Get market data based on instrument category
  async getMarketData(symbol: string, category: string, timeframe: string = '5min'): Promise<MarketDataResponse> {
    switch (category) {
      case 'forex':
      case 'synthetic':
        return this.getForexData(symbol, timeframe);
      case 'stocks':
      case 'indices':
        return this.getStockData(symbol, timeframe);
      case 'commodities':
        return this.getCommodityData(symbol, timeframe);
      default:
        throw new Error(`Unsupported category: ${category}`);
    }
  }

  // Clear cache for a specific symbol
  clearCache(symbol?: string, timeframe?: string): void {
    if (symbol && timeframe) {
      this.cache.delete(this.getCacheKey(symbol, timeframe));
    } else if (symbol) {
      // Clear all entries for a symbol
      const keysToDelete = Array.from(this.cache.keys()).filter(key => key.startsWith(symbol));
      keysToDelete.forEach(key => this.cache.delete(key));
    } else {
      // Clear entire cache
      this.cache.clear();
    }
  }
}

export const marketDataService = new MarketDataService();