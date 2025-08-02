import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { 
  Search, 
  TrendingUp, 
  Coins, 
  BarChart3, 
  Zap,
  Star,
  StarOff,
  Globe,
  Activity
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Instrument {
  symbol: string;
  name: string;
  category: 'forex' | 'synthetic' | 'indices' | 'commodities';
  description: string;
  tickSize: number;
  minLot: number;
  maxLot: number;
  pipValue: number;
  spread?: number;
}

interface InstrumentSelectorProps {
  selectedInstruments: string[];
  onInstrumentToggle: (symbol: string) => void;
  onClose?: () => void;
}

const INSTRUMENTS: Instrument[] = [
  // Forex Pairs
  { symbol: 'EURUSD', name: 'Euro/US Dollar', category: 'forex', description: 'Major currency pair', tickSize: 0.00001, minLot: 0.01, maxLot: 100, pipValue: 10, spread: 1.2 },
  { symbol: 'GBPUSD', name: 'British Pound/US Dollar', category: 'forex', description: 'Major currency pair', tickSize: 0.00001, minLot: 0.01, maxLot: 100, pipValue: 10, spread: 1.5 },
  { symbol: 'USDJPY', name: 'US Dollar/Japanese Yen', category: 'forex', description: 'Major currency pair', tickSize: 0.001, minLot: 0.01, maxLot: 100, pipValue: 10, spread: 1.0 },
  { symbol: 'GBPJPY', name: 'British Pound/Japanese Yen', category: 'forex', description: 'Cross currency pair', tickSize: 0.001, minLot: 0.01, maxLot: 100, pipValue: 10, spread: 2.2 },
  { symbol: 'AUDUSD', name: 'Australian Dollar/US Dollar', category: 'forex', description: 'Major currency pair', tickSize: 0.00001, minLot: 0.01, maxLot: 100, pipValue: 10, spread: 1.8 },
  { symbol: 'USDCAD', name: 'US Dollar/Canadian Dollar', category: 'forex', description: 'Major currency pair', tickSize: 0.00001, minLot: 0.01, maxLot: 100, pipValue: 10, spread: 1.6 },
  { symbol: 'EURJPY', name: 'Euro/Japanese Yen', category: 'forex', description: 'Cross currency pair', tickSize: 0.001, minLot: 0.01, maxLot: 100, pipValue: 10, spread: 1.9 },
  { symbol: 'EURGBP', name: 'Euro/British Pound', category: 'forex', description: 'Cross currency pair', tickSize: 0.00001, minLot: 0.01, maxLot: 100, pipValue: 10, spread: 1.7 },
  
  // Synthetic Indices (Deriv)
  { symbol: 'R_10', name: 'Volatility 10', category: 'synthetic', description: 'Simulates market volatility of 10%', tickSize: 0.001, minLot: 0.35, maxLot: 50, pipValue: 1, spread: 0.4 },
  { symbol: 'R_25', name: 'Volatility 25', category: 'synthetic', description: 'Simulates market volatility of 25%', tickSize: 0.001, minLot: 0.35, maxLot: 50, pipValue: 1, spread: 0.6 },
  { symbol: 'R_50', name: 'Volatility 50', category: 'synthetic', description: 'Simulates market volatility of 50%', tickSize: 0.001, minLot: 0.35, maxLot: 50, pipValue: 1, spread: 1.2 },
  { symbol: 'R_75', name: 'Volatility 75', category: 'synthetic', description: 'Simulates market volatility of 75%', tickSize: 0.001, minLot: 0.35, maxLot: 50, pipValue: 1, spread: 1.8 },
  { symbol: 'R_100', name: 'Volatility 100', category: 'synthetic', description: 'Simulates market volatility of 100%', tickSize: 0.001, minLot: 0.35, maxLot: 50, pipValue: 1, spread: 2.4 },
  { symbol: 'BOOM1000', name: 'Boom 1000', category: 'synthetic', description: 'Spikes approximately every 1000 ticks', tickSize: 0.001, minLot: 0.35, maxLot: 50, pipValue: 1, spread: 4.5 },
  { symbol: 'BOOM500', name: 'Boom 500', category: 'synthetic', description: 'Spikes approximately every 500 ticks', tickSize: 0.001, minLot: 0.35, maxLot: 50, pipValue: 1, spread: 6.8 },
  { symbol: 'CRASH1000', name: 'Crash 1000', category: 'synthetic', description: 'Drops approximately every 1000 ticks', tickSize: 0.001, minLot: 0.35, maxLot: 50, pipValue: 1, spread: 4.5 },
  { symbol: 'CRASH500', name: 'Crash 500', category: 'synthetic', description: 'Drops approximately every 500 ticks', tickSize: 0.001, minLot: 0.35, maxLot: 50, pipValue: 1, spread: 6.8 },
  
  // Stock Indices
  { symbol: 'US30', name: 'Dow Jones 30', category: 'indices', description: 'US stock index', tickSize: 1, minLot: 0.01, maxLot: 100, pipValue: 1, spread: 3.0 },
  { symbol: 'US500', name: 'S&P 500', category: 'indices', description: 'US stock index', tickSize: 0.1, minLot: 0.01, maxLot: 100, pipValue: 1, spread: 0.7 },
  { symbol: 'NAS100', name: 'NASDAQ 100', category: 'indices', description: 'US tech stock index', tickSize: 0.1, minLot: 0.01, maxLot: 100, pipValue: 1, spread: 1.0 },
  { symbol: 'GER30', name: 'DAX 30', category: 'indices', description: 'German stock index', tickSize: 0.1, minLot: 0.01, maxLot: 100, pipValue: 1, spread: 1.2 },
  { symbol: 'UK100', name: 'FTSE 100', category: 'indices', description: 'UK stock index', tickSize: 0.1, minLot: 0.01, maxLot: 100, pipValue: 1, spread: 1.5 },
  { symbol: 'FRA40', name: 'CAC 40', category: 'indices', description: 'French stock index', tickSize: 0.1, minLot: 0.01, maxLot: 100, pipValue: 1, spread: 1.8 },
  { symbol: 'JPN225', name: 'Nikkei 225', category: 'indices', description: 'Japanese stock index', tickSize: 1, minLot: 0.01, maxLot: 100, pipValue: 1, spread: 7.0 },
  
  // Commodities
  { symbol: 'XAUUSD', name: 'Gold vs US Dollar', category: 'commodities', description: 'Precious metal commodity', tickSize: 0.01, minLot: 0.01, maxLot: 100, pipValue: 1, spread: 0.35 },
  { symbol: 'XAGUSD', name: 'Silver vs US Dollar', category: 'commodities', description: 'Precious metal commodity', tickSize: 0.001, minLot: 0.01, maxLot: 100, pipValue: 5, spread: 0.024 },
  { symbol: 'XPTUSD', name: 'Platinum vs US Dollar', category: 'commodities', description: 'Precious metal commodity', tickSize: 0.01, minLot: 0.01, maxLot: 100, pipValue: 1, spread: 2.8 },
  { symbol: 'XPDUSD', name: 'Palladium vs US Dollar', category: 'commodities', description: 'Precious metal commodity', tickSize: 0.01, minLot: 0.01, maxLot: 100, pipValue: 1, spread: 150 },
  { symbol: 'USOIL', name: 'US Crude Oil', category: 'commodities', description: 'Energy commodity', tickSize: 0.01, minLot: 0.01, maxLot: 100, pipValue: 1, spread: 0.03 },
  { symbol: 'UKOIL', name: 'UK Brent Oil', category: 'commodities', description: 'Energy commodity', tickSize: 0.01, minLot: 0.01, maxLot: 100, pipValue: 1, spread: 0.03 },
];

const CATEGORY_ICONS = {
  forex: Globe,
  synthetic: Zap,
  indices: BarChart3,
  commodities: Coins,
};

const CATEGORY_COLORS = {
  forex: 'text-blue-400 bg-blue-500/20 border-blue-500/30',
  synthetic: 'text-purple-400 bg-purple-500/20 border-purple-500/30',
  indices: 'text-emerald-400 bg-emerald-500/20 border-emerald-500/30',
  commodities: 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30',
};

export function InstrumentSelector({ selectedInstruments, onInstrumentToggle, onClose }: InstrumentSelectorProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [favorites, setFavorites] = useState<string[]>(['EURUSD', 'GBPUSD', 'XAUUSD', 'R_25']);

  const filteredInstruments = INSTRUMENTS.filter(instrument => {
    const matchesSearch = instrument.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         instrument.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || instrument.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categorizedInstruments = {
    favorites: INSTRUMENTS.filter(inst => favorites.includes(inst.symbol)),
    forex: filteredInstruments.filter(inst => inst.category === 'forex'),
    synthetic: filteredInstruments.filter(inst => inst.category === 'synthetic'),
    indices: filteredInstruments.filter(inst => inst.category === 'indices'),
    commodities: filteredInstruments.filter(inst => inst.category === 'commodities'),
  };

  const toggleFavorite = (symbol: string) => {
    setFavorites(prev => 
      prev.includes(symbol) 
        ? prev.filter(s => s !== symbol)
        : [...prev, symbol]
    );
  };

  const renderInstrumentCard = (instrument: Instrument) => {
    const Icon = CATEGORY_ICONS[instrument.category];
    const isSelected = selectedInstruments.includes(instrument.symbol);
    const isFavorite = favorites.includes(instrument.symbol);
    
    return (
      <div
        key={instrument.symbol}
        className={cn(
          "p-3 rounded-lg border transition-all duration-200 cursor-pointer hover:scale-[1.02]",
          isSelected 
            ? "bg-blue-500/20 border-blue-500/50 shadow-lg" 
            : "bg-slate-900/50 border-slate-700/50 hover:border-slate-600/50"
        )}
        onClick={() => onInstrumentToggle(instrument.symbol)}
      >
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center space-x-2">
            <Icon size={16} className={CATEGORY_COLORS[instrument.category].split(' ')[0]} />
            <div>
              <h4 className="font-semibold text-white text-sm">{instrument.symbol}</h4>
              <p className="text-xs text-slate-400">{instrument.name}</p>
            </div>
          </div>
          <div className="flex items-center space-x-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(instrument.symbol);
              }}
              className="h-6 w-6 p-0 hover:bg-slate-700"
            >
              {isFavorite ? (
                <Star size={12} className="text-yellow-400 fill-current" />
              ) : (
                <StarOff size={12} className="text-slate-400" />
              )}
            </Button>
            {isSelected && (
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
            )}
          </div>
        </div>
        
        <p className="text-xs text-slate-400 mb-2">{instrument.description}</p>
        
        <div className="flex items-center justify-between text-xs">
          <Badge className={CATEGORY_COLORS[instrument.category]}>
            {instrument.category}
          </Badge>
          <div className="flex items-center space-x-2 text-slate-400">
            <span>Spread: {instrument.spread}</span>
            <span>•</span>
            <span>Min: {instrument.minLot}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Card className="bg-slate-900/95 backdrop-blur-xl border-slate-700/50 max-w-4xl mx-auto">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl font-bold text-white flex items-center">
            <Activity className="mr-2 text-blue-400" size={24} />
            Select Trading Instruments
          </CardTitle>
          {onClose && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-slate-400 hover:text-white"
            >
              ✕
            </Button>
          )}
        </div>
        
        {/* Search and Filters */}
        <div className="flex items-center space-x-4 mt-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
            <Input
              placeholder="Search instruments..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-slate-800/50 border-slate-600 text-white"
            />
          </div>
          
          <div className="flex items-center space-x-2">
            {['all', 'forex', 'synthetic', 'indices', 'commodities'].map((category) => (
              <Button
                key={category}
                variant={selectedCategory === category ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  "capitalize",
                  selectedCategory === category 
                    ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' 
                    : 'bg-slate-800/50 hover:bg-slate-700 border-slate-600 text-slate-300'
                )}
              >
                {category}
              </Button>
            ))}
          </div>
        </div>
        
        {/* Selected Count */}
        <div className="flex items-center justify-between mt-4 p-3 bg-slate-800/30 rounded-lg border border-slate-700/50">
          <span className="text-sm text-slate-400">
            Selected Instruments: <span className="text-blue-400 font-semibold">{selectedInstruments.length}</span>
          </span>
          {selectedInstruments.length > 0 && (
            <div className="flex items-center space-x-2">
              {selectedInstruments.slice(0, 3).map(symbol => (
                <Badge key={symbol} className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                  {symbol}
                </Badge>
              ))}
              {selectedInstruments.length > 3 && (
                <Badge className="bg-slate-600/20 text-slate-400">
                  +{selectedInstruments.length - 3} more
                </Badge>
              )}
            </div>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="max-h-96 overflow-y-auto">
        <div className="space-y-6">
          
          {/* Favorites */}
          {categorizedInstruments.favorites.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-yellow-400 mb-3 flex items-center">
                <Star size={16} className="mr-2 fill-current" />
                Favorites
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {categorizedInstruments.favorites.map(renderInstrumentCard)}
              </div>
            </div>
          )}
          
          {/* Categories */}
          {selectedCategory === 'all' ? (
            <>
              {Object.entries(categorizedInstruments).map(([category, instruments]) => {
                if (category === 'favorites' || instruments.length === 0) return null;
                const Icon = CATEGORY_ICONS[category as keyof typeof CATEGORY_ICONS];
                
                return (
                  <div key={category}>
                    <h3 className="text-sm font-semibold text-white mb-3 flex items-center capitalize">
                      <Icon size={16} className="mr-2" />
                      {category} ({instruments.length})
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {instruments.map(renderInstrumentCard)}
                    </div>
                  </div>
                );
              })}
            </>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredInstruments.map(renderInstrumentCard)}
            </div>
          )}
          
          {filteredInstruments.length === 0 && (
            <div className="text-center py-8">
              <Search className="mx-auto text-slate-600 mb-2" size={32} />
              <p className="text-slate-400">No instruments found matching your criteria</p>
            </div>
          )}
          
        </div>
      </CardContent>
    </Card>
  );
}