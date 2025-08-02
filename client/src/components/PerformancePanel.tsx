import { useTodaysSignals, usePerformanceStats } from '@/hooks/useSignals';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  TrendingUp, 
  TrendingDown, 
  Target, 
  Award, 
  BarChart3,
  DollarSign,
  Zap,
  Calendar,
  Activity
} from 'lucide-react';

export function PerformancePanel() {
  const { data: todaysSignals = [] } = useTodaysSignals();
  const { data: performanceStats = [] } = usePerformanceStats();

  // Calculate today's metrics
  const todaysWins = todaysSignals.filter(s => s.result === 'WIN').length;
  const todaysLosses = todaysSignals.filter(s => s.result === 'LOSS').length;
  const todaysTotal = todaysWins + todaysLosses;
  const todaysWinRate = todaysTotal > 0 ? (todaysWins / todaysTotal) * 100 : 0;
  
  const todaysProfit = todaysSignals.reduce((total, signal) => {
    if (signal.pnl) return total + parseFloat(signal.pnl);
    return total;
  }, 0);

  const todaysPips = todaysSignals.reduce((total, signal) => {
    if (signal.pips) return total + parseFloat(signal.pips);
    return total;
  }, 0);

  // Calculate weekly metrics (last 7 days)
  const weeklySignals = performanceStats.filter((stat: any) => {
    const statDate = new Date(stat.date);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return statDate >= weekAgo;
  });

  const weeklyProfit = weeklySignals.reduce((total: number, stat: any) => total + (stat.profit || 0), 0);
  const weeklyWins = weeklySignals.reduce((total: number, stat: any) => total + (stat.wins || 0), 0);
  const weeklyTotal = weeklySignals.reduce((total: number, stat: any) => total + (stat.total || 0), 0);
  const weeklyWinRate = weeklyTotal > 0 ? (weeklyWins / weeklyTotal) * 100 : 0;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <div className="h-full flex flex-col space-y-4 p-4">
      
      {/* Today's Performance Header */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white flex items-center">
            <Calendar className="mr-2 text-blue-400" size={18} />
            Today's Performance
          </h3>
          <Badge 
            variant={todaysProfit >= 0 ? 'default' : 'destructive'}
            className={`${
              todaysProfit >= 0 
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                : 'bg-red-500/20 text-red-400 border-red-500/30'
            } px-2 py-1`}
          >
            {todaysProfit >= 0 ? '+' : ''}{formatCurrency(todaysProfit)}
          </Badge>
        </div>

        {/* Today's Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-900/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-400">Win Rate</span>
              <Target className="text-blue-400" size={14} />
            </div>
            <div className="space-y-2">
              <p className="text-lg font-bold text-white">{todaysWinRate.toFixed(1)}%</p>
              <Progress 
                value={todaysWinRate} 
                className="h-2 bg-slate-800"
              />
              <p className="text-xs text-slate-400">{todaysWins}W / {todaysLosses}L</p>
            </div>
          </div>

          <div className="bg-slate-900/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-400">Total Pips</span>
              <Activity className="text-purple-400" size={14} />
            </div>
            <div>
              <p className={`text-lg font-bold ${todaysPips >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {todaysPips >= 0 ? '+' : ''}{todaysPips}
              </p>
              <p className="text-xs text-slate-400">{todaysSignals.length} signals</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Signals */}
      <div className="flex-1 space-y-3">
        <h4 className="text-sm font-medium text-white flex items-center">
          <BarChart3 className="mr-2 text-emerald-400" size={16} />
          Recent Signals
        </h4>
        
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {todaysSignals.length > 0 ? (
            todaysSignals.slice(0, 5).map((signal, index) => (
              <div
                key={signal.id}
                className="bg-slate-900/30 backdrop-blur-sm border border-slate-700/50 rounded-lg p-3 hover:border-slate-600/50 transition-colors"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <Badge
                      variant={signal.type === 'BUY' ? 'default' : 'destructive'}
                      className={`text-xs ${
                        signal.type === 'BUY'
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                          : 'bg-red-500/20 text-red-400 border-red-500/30'
                      }`}
                    >
                      {signal.type === 'BUY' ? (
                        <TrendingUp size={10} className="mr-1" />
                      ) : (
                        <TrendingDown size={10} className="mr-1" />
                      )}
                      {signal.type}
                    </Badge>
                    <span className="text-sm font-medium text-white">{signal.pair}</span>
                  </div>
                  <div className="text-right">
                    {signal.result && (
                      <Badge
                        variant={signal.result === 'WIN' ? 'default' : 'destructive'}
                        className={`text-xs ${
                          signal.result === 'WIN'
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                            : 'bg-red-500/20 text-red-400 border-red-500/30'
                        }`}
                      >
                        {signal.result}
                      </Badge>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">
                    {new Date(signal.timestamp).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                  <div className="flex items-center space-x-3">
                    {signal.pips && (
                      <span className={`font-mono ${
                        parseFloat(signal.pips) >= 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}>
                        {parseFloat(signal.pips) >= 0 ? '+' : ''}{signal.pips} pips
                      </span>
                    )}
                    {signal.pnl && (
                      <span className={`font-mono ${
                        parseFloat(signal.pnl) >= 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}>
                        {parseFloat(signal.pnl) >= 0 ? '+' : ''}${parseFloat(signal.pnl).toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <BarChart3 className="text-slate-600 mb-2" size={32} />
              <p className="text-slate-400 text-sm">No signals today</p>
              <p className="text-slate-500 text-xs">Performance data will appear here</p>
            </div>
          )}
        </div>
      </div>

      {/* Weekly Summary */}
      <div className="border-t border-slate-700/50 pt-3 space-y-3">
        <h4 className="text-sm font-medium text-white flex items-center">
          <Award className="mr-2 text-yellow-400" size={16} />
          Weekly Summary
        </h4>
        
        <div className="grid grid-cols-2 gap-3">
          <div className="text-center">
            <p className="text-xs text-slate-400 mb-1">Weekly P&L</p>
            <p className={`text-sm font-bold ${weeklyProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {formatCurrency(weeklyProfit)}
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-slate-400 mb-1">Win Rate</p>
            <p className="text-sm font-bold text-white">{weeklyWinRate.toFixed(1)}%</p>
          </div>
        </div>

        <div className="flex items-center justify-center">
          <div className="flex items-center space-x-2 text-xs text-slate-400">
            <Zap size={12} />
            <span>{weeklyTotal} signals this week</span>
          </div>
        </div>
      </div>
    </div>
  );
}