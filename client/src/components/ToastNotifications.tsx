import { useEffect } from 'react';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useToast } from '@/hooks/use-toast';
import { TrendingUp, TrendingDown, Wifi, WifiOff } from 'lucide-react';

export function ToastNotifications() {
  const { toast } = useToast();

  const { lastMessage, isConnected } = useWebSocket((message) => {
    handleWebSocketMessage(message);
  });

  const handleWebSocketMessage = (message: any) => {
    switch (message.type) {
      case 'signal':
        if (Array.isArray(message.data)) {
          // Multiple signals (initial load)
          return;
        }
        
        // Single new signal
        const signal = message.data;
        if (signal && signal.isActive) {
          const icon = signal.type === 'BUY' ? TrendingUp : TrendingDown;
          const iconColor = signal.type === 'BUY' ? 'text-green-500' : 'text-red-500';
          
          toast({
            title: `New ${signal.type} Signal`,
            description: `${signal.pair} at ${parseFloat(signal.entryPrice).toFixed(4)}`,
            duration: 5000,
          });

          // Play notification sound if available
          try {
            const audio = new Audio('/notification.mp3');
            audio.volume = 0.3;
            audio.play().catch(() => {
              // Ignore audio play errors (user interaction required)
            });
          } catch (error) {
            // Ignore audio errors
          }
        }
        break;

      case 'connection_status':
        const connection = message.data;
        if (connection && connection.isConnected) {
          toast({
            title: "MT5 Connected",
            description: `Account: ${connection.accountNumber || 'Unknown'}`,
            duration: 3000,
          });
        }
        break;

      case 'forex_data':
        // Handle forex data updates if needed
        break;

      default:
        console.log('Unknown message type:', message.type);
    }
  };

  // Show connection status changes
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    
    if (isConnected) {
      toast({
        title: "Connected",
        description: "Real-time data connection established",
        duration: 2000,
      });
    } else {
      timeoutId = setTimeout(() => {
        toast({
          title: "Disconnected",
          description: "Attempting to reconnect...",
          variant: "destructive",
          duration: 3000,
        });
      }, 3000); // Only show disconnect toast after 3 seconds
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [isConnected, toast]);

  return null; // This component only handles notifications
}
