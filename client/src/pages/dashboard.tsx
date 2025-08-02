import { useMT5Status, useActiveSignals, useTodaysSignals, usePerformanceStats } from '@/hooks/useSignals';
import { TradingChart } from '@/components/TradingChart';
import { SignalPanel } from '@/components/SignalPanel';
import { PerformancePanel } from '@/components/PerformancePanel';
import { InstrumentSelector } from '@/components/InstrumentSelector';
import { SignalHistoryModal } from '@/components/SignalHistoryModal';
import { ToastNotifications } from '@/components/ToastNotifications';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  BarChart3, 
  Settings, 
  History, 
  Wifi, 
  WifiOff, 
  TrendingUp, 
  TrendingDown,
  DollarSign,
  Activity,
  Clock,
  Target,
  Zap,
  Plus,
  Filter,
  Globe
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

export default function Dashboard() {
  const { data: mt5Status } = useMT5Status();
  const { data: activeSignals = [] } = useActiveSignals();
  const { data: todaysSignals = [] } = useTodaysSignals();
  const { data: performanceStats = [] } = usePerformanceStats();
  const [currentTime, setCurrentTime] = useState('');
  const [showInstrumentSelector, setShowInstrumentSelector] = useState(false);
  const [selectedInstruments, setSelectedInstruments] = useState<string[]>(['EURUSD']);
  const [currentInstrument, setCurrentInstrument] = useState('EURUSD');
  
  const queryClient = useQueryClient();

  // Fetch user's instruments
  const { data: userInstruments = [] } = useQuery({
    queryKey: ['/api/instruments'],
    queryFn: () => fetch('/api/instruments').then(res => res.json())
  });

  // Add instrument mutation
  const addInstrumentMutation = useMutation({
    mutationFn: (symbol: string) => apiRequest('/api/instruments', 'POST', { symbol }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/instruments'] });
    }
  });

  // Remove instrument mutation
  const removeInstrumentMutation = useMutation({
    mutationFn: (symbol: string) => apiRequest(`/api/instruments/${symbol}`, 'DELETE'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/instruments'] });
    }
  });

  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(new Date().toLocaleTimeString('en-US', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZone: 'GMT'
      }));
    };
    
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const todaysProfit = todaysSignals.reduce((total, signal) => {
    return total + (signal.pnl ? parseFloat(signal.pnl) : 0);
  }, 0);

  const todaysWinRate = todaysSignals.length > 0 
    ? (todaysSignals.filter(s => s.result === 'WIN').length / todaysSignals.length) * 100 
    : 0;

  // Handle instrument selection
  const handleInstrumentToggle = (symbol: string) => {
    if (selectedInstruments.includes(symbol)) {
      // Remove instrument
      setSelectedInstruments(prev => prev.filter(s => s !== symbol));
      removeInstrumentMutation.mutate(symbol);
      
      // If current instrument is removed, switch to first available
      if (currentInstrument === symbol && selectedInstruments.length > 1) {
        setCurrentInstrument(selectedInstruments.find(s => s !== symbol) || 'EURUSD');
      }
    } else {
      // Add instrument
      setSelectedInstruments(prev => [...prev, symbol]);
      addInstrumentMutation.mutate(symbol);
    }
  };

  // Initialize with user's saved instruments
  useEffect(() => {
    if (userInstruments.length > 0) {
      const activeInstruments = userInstruments
        .filter((inst: any) => inst.isActive)
        .map((inst: any) => inst.symbol);
      setSelectedInstruments(activeInstruments);
      
      if (activeInstruments.length > 0 && !activeInstruments.includes(currentInstrument)) {
        setCurrentInstrument(activeInstruments[0]);
      }
    }
  }, [userInstruments]);

  // Popular instrument quick-add buttons
  const popularInstruments = [
    { symbol: 'EURUSD', name: 'EUR/USD', category: 'forex' },
    { symbol: 'GBPJPY', name: 'GBP/JPY', category: 'forex' },
    { symbol: 'R_25', name: 'Volatility 25', category: 'synthetic' },
    { symbol: 'XAUUSD', name: 'Gold', category: 'commodities' },
    { symbol: 'NAS100', name: 'NASDAQ', category: 'indices' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900">
      <ToastNotifications />
      
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-4 -left-4 w-72 h-72 bg-blue-500/5 rounded-full animate-pulse"></div>
        <div className="absolute top-1/2 -right-4 w-96 h-96 bg-purple-500/5 rounded-full animate-pulse delay-1000"></div>
        <div className="absolute -bottom-8 left-1/3 w-80 h-80 bg-cyan-500/5 rounded-full animate-pulse delay-2000"></div>
      </div>

      {/* Header */}
      <header className="relative bg-slate-900/80 backdrop-blur-xl border-b border-slate-700/50 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg">
                <BarChart3 className="text-white" size={24} />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                  Forex ATM V17
                </h1>
                <p className="text-slate-400 text-sm">Professional Trading System</p>
              </div>
            </div>
            
            {/* Connection Status */}
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-slate-800/50 border border-slate-700">
                <div className={`relative flex items-center space-x-2`}>
                  <div 
                    className={`w-3 h-3 rounded-full ${
                      mt5Status?.isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'
                    }`}
                  >
                    {mt5Status?.isConnected && (
                      <div className="absolute inset-0 w-3 h-3 bg-emerald-500 rounded-full animate-ping opacity-75"></div>
                    )}
                  </div>
                  <span className={`text-sm font-medium ${
                    mt5Status?.isConnected ? 'text-emerald-400' : 'text-red-400'
                  }`}>
                    {mt5Status?.isConnected ? 'MT5 Connected' : 'MT5 Disconnected'}
                  </span>
                  {mt5Status?.isConnected ? (
                    <Wifi size={16} className="text-emerald-400" />
                  ) : (
                    <WifiOff size={16} className="text-red-400" />
                  )}
                </div>
              </div>

              {/* Live Time */}
              <div className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-slate-800/50 border border-slate-700">
                <Clock size={16} className="text-blue-400" />
                <span className="text-blue-400 font-mono text-sm">{currentTime} GMT</span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Current Instrument Display */}
            <div className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-slate-800/50 border border-slate-700">
              <Globe size={16} className="text-cyan-400" />
              <span className="text-white font-semibold">{currentInstrument}</span>
              <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 text-xs">
                {selectedInstruments.length} pairs
              </Badge>
            </div>

            {/* Instrument Selector Button */}
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setShowInstrumentSelector(true)}
              className="bg-slate-800/50 hover:bg-slate-700 border-slate-600 text-slate-300 hover:text-white"
            >
              <Plus size={16} className="mr-2" />
              Select Pairs
            </Button>

            <Button 
              variant="outline" 
              size="sm" 
              className="bg-slate-800/50 hover:bg-slate-700 border-slate-600 text-slate-300 hover:text-white"
            >
              <Settings size={16} className="mr-2" />
              Settings
            </Button>
          </div>
        </div>
      </header>

      {/* Stats Overview */}
      <div className="relative px-6 py-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-700/50 hover:border-blue-500/50 transition-all duration-300">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm">Active Signals</p>
                  <p className="text-2xl font-bold text-white">{activeSignals.length}</p>
                </div>
                <div className="p-2 bg-blue-500/20 rounded-lg">
                  <Activity className="text-blue-400" size={20} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-700/50 hover:border-emerald-500/50 transition-all duration-300">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm">Today's P&L</p>
                  <p className={`text-2xl font-bold ${todaysProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    ${todaysProfit.toFixed(2)}
                  </p>
                </div>
                <div className={`p-2 rounded-lg ${todaysProfit >= 0 ? 'bg-emerald-500/20' : 'bg-red-500/20'}`}>
                  <DollarSign className={todaysProfit >= 0 ? 'text-emerald-400' : 'text-red-400'} size={20} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-700/50 hover:border-purple-500/50 transition-all duration-300">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm">Win Rate</p>
                  <p className="text-2xl font-bold text-white">{todaysWinRate.toFixed(1)}%</p>
                </div>
                <div className="p-2 bg-purple-500/20 rounded-lg">
                  <Target className="text-purple-400" size={20} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-700/50 hover:border-cyan-500/50 transition-all duration-300">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm">Today's Trades</p>
                  <p className="text-2xl font-bold text-white">{todaysSignals.length}</p>
                </div>
                <div className="p-2 bg-cyan-500/20 rounded-lg">
                  <Zap className="text-cyan-400" size={20} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Instrument Selector */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-400 flex items-center">
              <Filter size={14} className="mr-2" />
              Quick Select Popular Instruments
            </h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowInstrumentSelector(true)}
              className="text-blue-400 hover:text-blue-300 text-xs"
            >
              View All Instruments →
            </Button>
          </div>
          <div className="flex items-center space-x-2">
            {popularInstruments.map((instrument) => (
              <Button
                key={instrument.symbol}
                variant="outline"
                size="sm"
                onClick={() => {
                  if (!selectedInstruments.includes(instrument.symbol)) {
                    handleInstrumentToggle(instrument.symbol);
                  }
                  setCurrentInstrument(instrument.symbol);
                }}
                className={`transition-all duration-200 ${
                  selectedInstruments.includes(instrument.symbol)
                    ? currentInstrument === instrument.symbol
                      ? 'bg-blue-500/30 border-blue-500 text-blue-300'
                      : 'bg-slate-700/50 border-slate-600 text-slate-300'
                    : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-300'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full ${
                    instrument.category === 'forex' ? 'bg-blue-400' :
                    instrument.category === 'synthetic' ? 'bg-purple-400' :
                    instrument.category === 'commodities' ? 'bg-yellow-400' :
                    'bg-emerald-400'
                  }`}></div>
                  <span className="font-mono text-xs">{instrument.symbol}</span>
                  <span className="text-xs opacity-70">{instrument.name}</span>
                </div>
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Dashboard Grid */}
      <main className="relative px-6 pb-6">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 h-[calc(100vh-280px)]">
          
          {/* Signal Panel */}
          <div className="xl:col-span-3">
            <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-700/50 h-full">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold text-white flex items-center">
                  <Activity className="mr-2 text-blue-400" size={20} />
                  Live Signals
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <SignalPanel />
              </CardContent>
            </Card>
          </div>

          {/* Trading Chart */}
          <div className="xl:col-span-6">
            <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-700/50 h-full">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold text-white flex items-center">
                  <BarChart3 className="mr-2 text-emerald-400" size={20} />
                  {currentInstrument} Chart
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <TradingChart pair={currentInstrument} />
              </CardContent>
            </Card>
          </div>

          {/* Performance Panel */}
          <div className="xl:col-span-3">
            <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-700/50 h-full">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold text-white flex items-center">
                  <TrendingUp className="mr-2 text-purple-400" size={20} />
                  Performance
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <PerformancePanel />
              </CardContent>
            </Card>
          </div>
          
        </div>
      </main>

      {/* Floating Action Button for Signal History */}
      <div className="fixed bottom-8 right-8">
        <SignalHistoryModal>
          <Button 
            size="lg" 
            className="h-14 w-14 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 shadow-lg hover:shadow-xl transition-all duration-300 group"
          >
            <History size={24} className="group-hover:scale-110 transition-transform duration-300" />
          </Button>
        </SignalHistoryModal>
      </div>

      {/* Instrument Selector Modal */}
      {showInstrumentSelector && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-6xl mx-4">
            <InstrumentSelector
              selectedInstruments={selectedInstruments}
              onInstrumentToggle={handleInstrumentToggle}
              onClose={() => setShowInstrumentSelector(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}