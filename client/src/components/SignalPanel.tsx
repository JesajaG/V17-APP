import { useState } from 'react';
import { useActiveSignals, useEmaSettings, useUpdateEmaSettings } from '@/hooks/useSignals';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Target, Settings, TrendingUp, TrendingDown, Zap, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Signal } from '@shared/schema';

export function SignalPanel() {
  const { data: activeSignals, isLoading: signalsLoading } = useActiveSignals();
  const { data: emaSettings } = useEmaSettings();
  const updateEmaSettings = useUpdateEmaSettings();
  const { toast } = useToast();

  const [localEmaSettings, setLocalEmaSettings] = useState({
    fastPeriod: emaSettings?.fastPeriod || 25,
    slowPeriod: emaSettings?.slowPeriod || 100,
    shift: emaSettings?.shift || -5,
  });

  const handleUpdateSettings = async () => {
    try {
      await updateEmaSettings.mutateAsync(localEmaSettings);
      toast({
        title: "Settings Updated",
        description: "EMA settings have been updated successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update EMA settings.",
        variant: "destructive",
      });
    }
  };

  const formatPrice = (price: string | number) => {
    return typeof price === 'string' ? parseFloat(price).toFixed(4) : price.toFixed(4);
  };

  const calculatePnL = (signal: Signal) => {
    if (!signal.currentPrice || !signal.entryPrice) return { pips: 0, value: 0 };
    
    const current = parseFloat(signal.currentPrice);
    const entry = parseFloat(signal.entryPrice);
    const pipValue = signal.pair.includes('JPY') ? 0.01 : 0.0001;
    
    let pips = 0;
    if (signal.type === 'BUY') {
      pips = (current - entry) / pipValue;
    } else {
      pips = (entry - current) / pipValue;
    }
    
    return {
      pips: Math.round(pips),
      value: Math.round(pips * 10), // Assume $10 per pip
    };
  };

  const getTimeSinceSignal = (timestamp: Date) => {
    const now = new Date();
    const signalTime = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - signalTime.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const hours = Math.floor(diffInMinutes / 60);
    return `${hours}h ${diffInMinutes % 60}m ago`;
  };

  return (
    <div className="h-full flex flex-col">
      {/* Active Signals */}
      <div className="flex-1 overflow-hidden">
        <div className="p-4 space-y-4 h-full overflow-y-auto">
          {signalsLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="flex flex-col items-center space-y-2">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-400"></div>
                <p className="text-slate-400 text-sm">Loading signals...</p>
              </div>
            </div>
          ) : activeSignals && activeSignals.length > 0 ? (
            <div className="space-y-3">
              {activeSignals.map((signal) => {
                const pnl = calculatePnL(signal);
                const isPositive = pnl.pips >= 0;
                
                return (
                  <div
                    key={signal.id}
                    className={`relative p-4 rounded-lg border backdrop-blur-sm transition-all duration-300 hover:scale-[1.02] ${
                      signal.type === 'BUY' 
                        ? 'signal-card-buy border-emerald-500/30 hover:border-emerald-500/50' 
                        : 'signal-card-sell border-red-500/30 hover:border-red-500/50'
                    }`}
                  >
                    {/* Signal Type Badge */}
                    <div className="absolute top-2 right-2">
                      <Badge 
                        variant={signal.type === 'BUY' ? 'default' : 'destructive'}
                        className={`${
                          signal.type === 'BUY' 
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                            : 'bg-red-500/20 text-red-400 border-red-500/30'
                        } animate-pulse`}
                      >
                        {signal.type === 'BUY' ? (
                          <TrendingUp size={12} className="mr-1" />
                        ) : (
                          <TrendingDown size={12} className="mr-1" />
                        )}
                        {signal.type}
                      </Badge>
                    </div>

                    {/* Signal Header */}
                    <div className="mb-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-white">{signal.pair}</h3>
                        <div className="flex items-center space-x-1 text-xs text-slate-400">
                          <Clock size={12} />
                          <span>{getTimeSinceSignal(signal.timestamp)}</span>
                        </div>
                      </div>
                      <p className="text-slate-400 text-sm">{signal.timeframe} • {signal.source}</p>
                    </div>

                    {/* Price Information */}
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div className="space-y-1">
                        <p className="text-xs text-slate-400">Entry Price</p>
                        <p className="text-sm font-mono text-white">{formatPrice(signal.entryPrice)}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs text-slate-400">Current Price</p>
                        <p className="text-sm font-mono text-white">
                          {signal.currentPrice ? formatPrice(signal.currentPrice) : 'N/A'}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs text-slate-400">Target</p>
                        <p className="text-sm font-mono text-emerald-400">
                          {signal.targetPrice ? formatPrice(signal.targetPrice) : 'N/A'}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs text-slate-400">Stop Loss</p>
                        <p className="text-sm font-mono text-red-400">
                          {signal.stopLoss ? formatPrice(signal.stopLoss) : 'N/A'}
                        </p>
                      </div>
                    </div>

                    {/* P&L Display */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-700/50">
                      <div className="flex items-center space-x-2">
                        <Zap size={16} className={isPositive ? 'text-emerald-400' : 'text-red-400'} />
                        <span className="text-xs text-slate-400">P&L:</span>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-bold ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
                          {isPositive ? '+' : ''}{pnl.pips} pips
                        </p>
                        <p className={`text-xs ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
                          {isPositive ? '+' : ''}${pnl.value}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-32 text-center">
              <Target className="text-slate-600 mb-2" size={32} />
              <p className="text-slate-400 text-sm">No active signals</p>
              <p className="text-slate-500 text-xs">Waiting for MT5 crossover signals...</p>
            </div>
          )}
        </div>
      </div>

      {/* EMA Settings Panel */}
      <div className="border-t border-slate-700/50 p-4 bg-slate-900/30">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-medium text-white flex items-center">
            <Settings className="mr-2 text-blue-400" size={16} />
            EMA Settings
          </h4>
        </div>
        
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="fastPeriod" className="text-xs text-slate-400">Fast EMA</Label>
              <Input
                id="fastPeriod"
                type="number"
                value={localEmaSettings.fastPeriod}
                onChange={(e) => setLocalEmaSettings(prev => ({ ...prev, fastPeriod: parseInt(e.target.value) }))}
                className="h-8 bg-slate-800/50 border-slate-600 text-white text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="slowPeriod" className="text-xs text-slate-400">Slow EMA</Label>
              <Input
                id="slowPeriod"
                type="number"
                value={localEmaSettings.slowPeriod}
                onChange={(e) => setLocalEmaSettings(prev => ({ ...prev, slowPeriod: parseInt(e.target.value) }))}
                className="h-8 bg-slate-800/50 border-slate-600 text-white text-sm"
              />
            </div>
          </div>
          
          <div className="space-y-1">
            <Label htmlFor="shift" className="text-xs text-slate-400">Shift</Label>
            <Input
              id="shift"
              type="number"
              value={localEmaSettings.shift}
              onChange={(e) => setLocalEmaSettings(prev => ({ ...prev, shift: parseInt(e.target.value) }))}
              className="h-8 bg-slate-800/50 border-slate-600 text-white text-sm"
            />
          </div>
          
          <Button
            onClick={handleUpdateSettings}
            disabled={updateEmaSettings.isPending}
            className="w-full h-8 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/30 text-blue-400 text-sm"
            variant="outline"
          >
            {updateEmaSettings.isPending ? 'Updating...' : 'Update Settings'}
          </Button>
        </div>
      </div>
    </div>
  );
}