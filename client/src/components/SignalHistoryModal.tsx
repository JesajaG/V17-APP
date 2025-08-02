import { useState } from 'react';
import { useSignalHistory } from '@/hooks/useSignals';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { History, Download, TrendingUp, TrendingDown } from 'lucide-react';
import { exportSignalsToCSV } from '@/lib/csvExport';
import { useToast } from '@/hooks/use-toast';

interface SignalHistoryModalProps {
  children: React.ReactNode;
}

export function SignalHistoryModal({ children }: SignalHistoryModalProps) {
  const [open, setOpen] = useState(false);
  const { data: signalHistory, isLoading } = useSignalHistory(200, 0);
  const { toast } = useToast();

  const handleExportCSV = () => {
    if (signalHistory && signalHistory.length > 0) {
      exportSignalsToCSV(signalHistory);
      toast({
        title: "Export Successful",
        description: "Signal history has been exported to CSV.",
      });
    } else {
      toast({
        title: "No Data",
        description: "No signal history available to export.",
        variant: "destructive",
      });
    }
  };

  const formatPrice = (price: string | number | null) => {
    if (!price) return '-';
    return typeof price === 'string' ? parseFloat(price).toFixed(4) : price.toFixed(4);
  };

  const formatDateTime = (timestamp: string | Date) => {
    return new Date(timestamp).toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-6xl max-h-[90vh] bg-dark-800 border-dark-600 text-white">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold flex items-center">
              <History className="mr-2 text-primary" size={24} />
              Signal History
            </DialogTitle>
            <Button
              onClick={handleExportCSV}
              className="bg-success hover:bg-green-600 text-white"
              disabled={!signalHistory || signalHistory.length === 0}
            >
              <Download className="mr-2" size={16} />
              Export CSV
            </Button>
          </div>
        </DialogHeader>
        
        <ScrollArea className="h-[70vh] w-full">
          {isLoading ? (
            <div className="flex items-center justify-center h-40">
              <div className="text-gray-400">Loading signal history...</div>
            </div>
          ) : signalHistory && signalHistory.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow className="border-dark-600 hover:bg-dark-700">
                  <TableHead className="text-gray-400">Date/Time</TableHead>
                  <TableHead className="text-gray-400">Pair</TableHead>
                  <TableHead className="text-gray-400">Type</TableHead>
                  <TableHead className="text-gray-400">Entry</TableHead>
                  <TableHead className="text-gray-400">Exit</TableHead>
                  <TableHead className="text-gray-400">Pips</TableHead>
                  <TableHead className="text-gray-400">P&L</TableHead>
                  <TableHead className="text-gray-400">Result</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {signalHistory.map((signal) => (
                  <TableRow 
                    key={signal.id} 
                    className="border-dark-700 hover:bg-dark-700"
                  >
                    <TableCell className="font-mono text-sm">
                      {formatDateTime(signal.timestamp)}
                    </TableCell>
                    <TableCell className="font-medium">
                      {signal.pair}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={signal.type === 'BUY' ? 'default' : 'destructive'}
                        className={`${signal.type === 'BUY' ? 'bg-success' : 'bg-danger'} text-white`}
                      >
                        {signal.type === 'BUY' ? (
                          <TrendingUp size={12} className="mr-1" />
                        ) : (
                          <TrendingDown size={12} className="mr-1" />
                        )}
                        {signal.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono">
                      {formatPrice(signal.entryPrice)}
                    </TableCell>
                    <TableCell className="font-mono">
                      {signal.exitPrice ? formatPrice(signal.exitPrice) : '-'}
                    </TableCell>
                    <TableCell className={`font-mono ${
                      signal.pips && parseFloat(signal.pips) > 0 ? 'text-success' : 
                      signal.pips && parseFloat(signal.pips) < 0 ? 'text-danger' : 
                      'text-gray-400'
                    }`}>
                      {signal.pips ? 
                        `${parseFloat(signal.pips) > 0 ? '+' : ''}${parseFloat(signal.pips).toFixed(0)}` : 
                        '-'
                      }
                    </TableCell>
                    <TableCell className={`font-mono ${
                      signal.pnl && parseFloat(signal.pnl) > 0 ? 'text-success' : 
                      signal.pnl && parseFloat(signal.pnl) < 0 ? 'text-danger' : 
                      'text-gray-400'
                    }`}>
                      {signal.pnl ? 
                        `$${parseFloat(signal.pnl) > 0 ? '+' : ''}${parseFloat(signal.pnl).toFixed(0)}` : 
                        '-'
                      }
                    </TableCell>
                    <TableCell>
                      {signal.result ? (
                        <Badge
                          variant={signal.result === 'WIN' ? 'default' : 'destructive'}
                          className={`${signal.result === 'WIN' ? 'bg-success' : 'bg-danger'} text-white`}
                        >
                          {signal.result}
                        </Badge>
                      ) : signal.isActive ? (
                        <Badge variant="outline" className="border-warning text-warning">
                          ACTIVE
                        </Badge>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="flex items-center justify-center h-40">
              <div className="text-gray-400">No signal history available</div>
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
