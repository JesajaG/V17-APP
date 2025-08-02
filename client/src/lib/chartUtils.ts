export interface ChartDataPoint {
  time: string;
  price: number;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  volume?: number;
}

export interface EMAData {
  ema25: number[];
  ema100: number[];
}

export function calculateEMA(data: number[], period: number): number[] {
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

export function calculateBollingerBands(data: number[], period: number = 20, stdDev: number = 2) {
  const sma = [];
  const upperBand = [];
  const lowerBand = [];
  
  for (let i = period - 1; i < data.length; i++) {
    const slice = data.slice(i - period + 1, i + 1);
    const mean = slice.reduce((sum, price) => sum + price, 0) / period;
    const variance = slice.reduce((sum, price) => sum + Math.pow(price - mean, 2), 0) / period;
    const standardDeviation = Math.sqrt(variance);
    
    sma.push(mean);
    upperBand.push(mean + (standardDeviation * stdDev));
    lowerBand.push(mean - (standardDeviation * stdDev));
  }
  
  return { sma, upperBand, lowerBand };
}

export function generateTimeLabels(count: number, intervalMinutes: number = 15): string[] {
  const now = new Date();
  const labels = [];
  
  for (let i = count - 1; i >= 0; i--) {
    const time = new Date(now.getTime() - i * intervalMinutes * 60 * 1000);
    labels.push(time.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit'
    }));
  }
  
  return labels;
}

export function generateMockPriceData(
  basePrice: number = 1.0800,
  count: number = 50,
  volatility: number = 0.01
): ChartDataPoint[] {
  const data: ChartDataPoint[] = [];
  let currentPrice = basePrice;
  
  for (let i = 0; i < count; i++) {
    const change = (Math.random() - 0.5) * volatility;
    currentPrice += change;
    
    const high = currentPrice + Math.random() * volatility * 0.5;
    const low = currentPrice - Math.random() * volatility * 0.5;
    const open = i === 0 ? basePrice : data[i - 1].close || currentPrice;
    
    data.push({
      time: generateTimeLabels(1, 15)[0],
      price: currentPrice,
      open,
      high,
      low,
      close: currentPrice,
      volume: Math.floor(Math.random() * 1000) + 100,
    });
  }
  
  return data;
}

export function detectSignalCrossover(
  ema25: number[],
  ema100: number[],
  index: number
): 'BUY' | 'SELL' | null {
  if (index < 1 || index >= ema25.length || index >= ema100.length) {
    return null;
  }
  
  const currentFast = ema25[index];
  const currentSlow = ema100[index];
  const prevFast = ema25[index - 1];
  const prevSlow = ema100[index - 1];
  
  // BUY signal: Fast EMA crosses above Slow EMA
  if (currentFast > currentSlow && prevFast <= prevSlow) {
    return 'BUY';
  }
  
  // SELL signal: Fast EMA crosses below Slow EMA
  if (currentFast < currentSlow && prevFast >= prevSlow) {
    return 'SELL';
  }
  
  return null;
}

export function formatPrice(price: number, pair: string): string {
  const decimals = pair.includes('JPY') ? 2 : 4;
  return price.toFixed(decimals);
}

export function calculatePipValue(pair: string): number {
  return pair.includes('JPY') ? 0.01 : 0.0001;
}

export function calculatePips(entryPrice: number, exitPrice: number, pair: string, type: 'BUY' | 'SELL'): number {
  const pipValue = calculatePipValue(pair);
  let pips = 0;
  
  if (type === 'BUY') {
    pips = (exitPrice - entryPrice) / pipValue;
  } else {
    pips = (entryPrice - exitPrice) / pipValue;
  }
  
  return Math.round(pips);
}
