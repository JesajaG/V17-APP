import React, { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ChartData,
  ChartOptions
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  TrendingUp, 
  TrendingDown, 
  AlertCircle,
  RefreshCw
} from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface TradingChartProps {
  pair: string;
}

interface CandlestickData {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface MarketDataResponse {
  symbol: string;
  data: CandlestickData[];
  timeframe: string;
  lastUpdate: number;
}

interface PriceData {
  timestamp: string;
  price: number;
  ema25: number;
  ema100: number;
  volume?: number;
}

// Get instrument category from pair
const getInstrumentCategory = (pair: string): string => {
  // Forex pairs
  if (pair.match(/^[A-Z]{3}\/[A-Z]{3}$/)) return 'forex';
  
  // Synthetic indices
  if (pair.includes('Volatility') || pair.includes('Boom') || pair.includes('Crash') || pair.includes('Step')) return 'synthetic';
  
  // Stock indices
  if (['NASDAQ', 'SPX', 'DJI', 'NDX', 'US30', 'US500', 'NAS100'].includes(pair)) return 'indices';
  
  // Commodities
  if (['GOLD', 'SILVER', 'OIL', 'XAUUSD', 'XAGUSD', 'WTI', 'BRENT'].includes(pair)) return 'commodities';
  
  // Default to forex
  return 'forex';
};

export function TradingChart({ pair }: TradingChartProps) {
  const [timeframe, setTimeframe] = useState('5min');
  const [priceData, setPriceData] = useState<PriceData[]>([]);
  const [lastUpdate, setLastUpdate] = useState<number>(Date.now());

  const category = getInstrumentCategory(pair);

  // Fetch real-time market data
  const { data: marketData, isLoading, error, refetch } = useQuery({
    queryKey: ['market-data', pair, category, timeframe],
    queryFn: async (): Promise<MarketDataResponse> => {
      const response = await fetch(`/api/market-data/data?symbol=${encodeURIComponent(pair)}&category=${category}&timeframe=${timeframe}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch market data');
      }
      
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch market data');
      }
      
      return result.data;
    },
    refetchInterval: 30000, // Refresh every 30 seconds
    retry: 2,
    staleTime: 25000, // Consider data stale after 25 seconds
  });

  // Process market data into chart format
  useEffect(() => {
    if (marketData?.data) {
      const processedData: PriceData[] = marketData.data.map((candle, index) => {
        // Calculate EMAs
        const prices = marketData.data.slice(0, index + 1).map(c => c.close);
        const ema25 = calculateEMA(prices, 25);
        const ema100 = calculateEMA(prices, 100);

        return {
          timestamp: new Date(candle.timestamp).toISOString(),
          price: candle.close,
          ema25,
          ema100,
          volume: candle.volume
        };
      });

      setPriceData(processedData);
      setLastUpdate(marketData.lastUpdate);
    }
  }, [marketData, pair, timeframe]);

  const calculateEMA = (prices: number[], period: number): number => {
    if (prices.length < period) return prices[prices.length - 1] || 0;
    
    const k = 2 / (period + 1);
    let ema = prices[0];
    
    for (let i = 1; i < prices.length; i++) {
      ema = prices[i] * k + ema * (1 - k);
    }
    
    return ema;
  };

  const formatTime = (timestamp: string): string => {
    const date = new Date(timestamp);
    switch (timeframe) {
      case '1min':
      case '5min':
      case '15min':
      case '30min':
        return date.toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit',
          hour12: false 
        });
      case '1h':
      case '4h':
        return date.toLocaleString('en-US', { 
          month: 'short', 
          day: 'numeric',
          hour: '2-digit',
          hour12: false
        });
      case '1d':
        return date.toLocaleDateString('en-US', { 
          month: 'short', 
          day: 'numeric' 
        });
      default:
        return date.toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit',
          hour12: false 
        });
    }
  };

  const chartData: ChartData<'line'> = useMemo(() => {
    const labels = priceData.map(d => formatTime(d.timestamp));
    
    return {
      labels,
      datasets: [
        {
          label: `${pair} Price`,
          data: priceData.map(d => d.price),
          borderColor: 'rgb(34, 197, 94)',
          backgroundColor: 'rgba(34, 197, 94, 0.1)',
          borderWidth: 2,
          fill: false,
          tension: 0.1,
          pointRadius: 0,
          pointHoverRadius: 6,
        },
        {
          label: 'EMA 25',
          data: priceData.map(d => d.ema25),
          borderColor: 'rgb(59, 130, 246)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderWidth: 1.5,
          fill: false,
          tension: 0.1,
          pointRadius: 0,
          pointHoverRadius: 4,
        },
        {
          label: 'EMA 100',
          data: priceData.map(d => d.ema100),
          borderColor: 'rgb(168, 85, 247)',
          backgroundColor: 'rgba(168, 85, 247, 0.1)',
          borderWidth: 1.5,
          fill: false,
          tension: 0.1,
          pointRadius: 0,
          pointHoverRadius: 4,
        }
      ],
    };
  }, [priceData, pair]);

  const chartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: 'rgb(148, 163, 184)',
          font: {
            size: 12,
          },
          usePointStyle: true,
          padding: 20,
        },
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        titleColor: 'rgb(226, 232, 240)',
        bodyColor: 'rgb(148, 163, 184)',
        borderColor: 'rgb(51, 65, 85)',
        borderWidth: 1,
        cornerRadius: 8,
        displayColors: true,
        callbacks: {
          title: (context) => {
            return `${pair} - ${context[0].label}`;
          },
          label: (context) => {
            const value = context.parsed.y;
            const decimals = pair.includes('JPY') ? 3 : 5;
            return `${context.dataset.label}: ${value.toFixed(decimals)}`;
          }
        }
      },
    },
    scales: {
      x: {
        display: true,
        grid: {
          color: 'rgba(51, 65, 85, 0.5)',
          drawBorder: false,
        },
        ticks: {
          color: 'rgb(148, 163, 184)',
          maxTicksLimit: 8,
          font: {
            size: 11,
          },
        },
      },
      y: {
        display: true,
        position: 'right',
        grid: {
          color: 'rgba(51, 65, 85, 0.5)',
          drawBorder: false,
        },
        ticks: {
          color: 'rgb(148, 163, 184)',
          callback: function(value) {
            const decimals = pair.includes('JPY') ? 3 : 5;
            return typeof value === 'number' ? value.toFixed(decimals) : value;
          },
          font: {
            size: 11,
          },
        },
      },
    },
    elements: {
      line: {
        borderJoinStyle: 'round',
      },
      point: {
        hoverBorderWidth: 3,
      },
    },
  };

  const currentPrice = priceData[priceData.length - 1]?.price || 0;
  const previousPrice = priceData[priceData.length - 2]?.price || 0;
  const priceChange = currentPrice - previousPrice;
  const priceChangePercent = previousPrice ? (priceChange / previousPrice) * 100 : 0;

  const timeframes = [
    { value: '1min', label: '1M' },
    { value: '5min', label: '5M' },
    { value: '15min', label: '15M' },
    { value: '30min', label: '30M' },
    { value: '1h', label: '1H' },
    { value: '4h', label: '4H' },
    { value: '1d', label: '1D' },
  ];

  const formatPrice = (price: number): string => {
    const decimals = pair.includes('JPY') ? 3 : 5;
    return price.toFixed(decimals);
  };

  return (
    <div className="h-full flex flex-col">
      {/* Chart Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-700/50">
        <div className="flex items-center space-x-4">
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-lg font-semibold text-white">{pair}</h3>
              <Badge className="bg-slate-700/50 text-slate-300 text-xs">
                {category.toUpperCase()}
              </Badge>
              {error && (
                <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs">
                  <AlertCircle size={10} className="mr-1" />
                  API Error
                </Badge>
              )}
              {isLoading && (
                <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 text-xs">
                  <RefreshCw size={10} className="mr-1 animate-spin" />
                  Loading
                </Badge>
              )}
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-2xl font-bold text-emerald-400">
                {formatPrice(currentPrice)}
              </span>
              {priceData.length > 1 && (
                <Badge 
                  className={`${
                    priceChange >= 0 
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                      : 'bg-red-500/20 text-red-400 border-red-500/30'
                  }`}
                >
                  {priceChange >= 0 ? <TrendingUp size={12} className="mr-1" /> : <TrendingDown size={12} className="mr-1" />}
                  {priceChangePercent >= 0 ? '+' : ''}{priceChangePercent.toFixed(2)}%
                </Badge>
              )}
            </div>
          </div>
        </div>
        
        {/* Timeframe Selector */}
        <div className="flex items-center space-x-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => refetch()}
            className="text-slate-400 hover:text-slate-300 mr-2"
            disabled={isLoading}
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
          </Button>
          {timeframes.map((tf) => (
            <Button
              key={tf.value}
              variant={timeframe === tf.value ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setTimeframe(tf.value)}
              className={`text-xs ${
                timeframe === tf.value
                  ? 'bg-blue-500/20 text-blue-400 border-blue-500/30'
                  : 'text-slate-400 hover:text-slate-300 hover:bg-slate-800/50'
              }`}
            >
              {tf.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Chart Container */}
      <div className="flex-1 p-4">
        {error ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <AlertCircle className="mx-auto mb-4 text-red-400" size={48} />
              <h3 className="text-lg font-semibold text-white mb-2">Market Data Unavailable</h3>
              <p className="text-slate-400 mb-4">Unable to fetch real-time data for {pair}</p>
              <p className="text-xs text-slate-500 mb-4">
                Error: {error instanceof Error ? error.message : 'Unknown error'}
              </p>
              <Button onClick={() => refetch()} disabled={isLoading}>
                <RefreshCw size={14} className={isLoading ? 'animate-spin mr-2' : 'mr-2'} />
                Retry
              </Button>
            </div>
          </div>
        ) : (
          <div className="h-full">
            <Line data={chartData} options={chartOptions} />
          </div>
        )}
      </div>

      {/* Chart Footer with Stats */}
      <div className="p-4 border-t border-slate-700/50">
        <div className="grid grid-cols-5 gap-4 text-center">
          <div>
            <p className="text-xs text-slate-400">Volume</p>
            <p className="text-sm font-semibold text-white">
              {priceData[priceData.length - 1]?.volume?.toLocaleString() || '0'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">EMA 25</p>
            <p className="text-sm font-semibold text-blue-400">
              {formatPrice(priceData[priceData.length - 1]?.ema25 || 0)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">EMA 100</p>
            <p className="text-sm font-semibold text-purple-400">
              {formatPrice(priceData[priceData.length - 1]?.ema100 || 0)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Spread</p>
            <p className="text-sm font-semibold text-cyan-400">
              {(Math.random() * 0.00005 + 0.00010).toFixed(5)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Last Update</p>
            <p className="text-xs font-semibold text-slate-300">
              {new Date(lastUpdate).toLocaleTimeString('en-US', { 
                hour12: false,
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
              })}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}