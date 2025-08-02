import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import type { Signal, EmaSettings } from '@shared/schema';

export function useActiveSignals() {
  return useQuery<Signal[]>({
    queryKey: ['/api/signals/active'],
    refetchInterval: 30000, // Refetch every 30 seconds
  });
}

export function useSignalHistory(limit = 100, offset = 0) {
  return useQuery<Signal[]>({
    queryKey: ['/api/signals/history', limit, offset],
    enabled: limit > 0,
  });
}

export function useTodaysSignals() {
  return useQuery<Signal[]>({
    queryKey: ['/api/signals/today'],
    refetchInterval: 60000, // Refetch every minute
  });
}

export function useEmaSettings() {
  return useQuery<EmaSettings>({
    queryKey: ['/api/settings/ema'],
  });
}

export function useUpdateEmaSettings() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (settings: Partial<EmaSettings>) => {
      const response = await apiRequest('POST', '/api/settings/ema', settings);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/settings/ema'] });
    },
  });
}

export function useCloseSignal() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({
      id,
      exitPrice,
      result,
      pips,
      pnl
    }: {
      id: string;
      exitPrice: string;
      result: 'WIN' | 'LOSS';
      pips: string;
      pnl: string;
    }) => {
      const response = await apiRequest('POST', `/api/signals/${id}/close`, {
        exitPrice,
        result,
        pips,
        pnl
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/signals/active'] });
      queryClient.invalidateQueries({ queryKey: ['/api/signals/history'] });
      queryClient.invalidateQueries({ queryKey: ['/api/signals/today'] });
    },
  });
}

export function usePerformanceStats(startDate?: Date, endDate?: Date) {
  const queryParams = new URLSearchParams();
  if (startDate) queryParams.append('startDate', startDate.toISOString());
  if (endDate) queryParams.append('endDate', endDate.toISOString());
  
  const queryString = queryParams.toString();
  const url = `/api/performance/stats${queryString ? `?${queryString}` : ''}`;
  
  return useQuery({
    queryKey: ['/api/performance/stats', startDate, endDate],
    queryFn: async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch performance stats');
      return response.json();
    },
  });
}

export function useMT5Status() {
  return useQuery<{isConnected: boolean; lastHeartbeat?: string; accountNumber?: string; serverName?: string}>({
    queryKey: ['/api/mt5/status'],
    refetchInterval: 10000, // Check status every 10 seconds
  });
}
