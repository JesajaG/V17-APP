import { signalDetector } from './signalDetector';
import { storage } from '../storage';
import type { InsertForexData } from '@shared/schema';

export class MT5IntegrationService {
  private checkExitInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.startExitChecker();
  }

  async handleMT5ForexData(data: InsertForexData) {
    try {
      // Store the forex data
      const storedData = await storage.createForexData(data);
      
      // Detect signals based on the new data
      const signal = await signalDetector.detectSignals(storedData);
      
      return { storedData, signal };
    } catch (error) {
      console.error('Error handling MT5 forex data:', error);
      throw error;
    }
  }

  async handleMT5Signal(signalData: any) {
    try {
      // Process incoming signal from MT5
      const signal = await storage.createSignal(signalData);
      console.log('MT5 signal processed:', signal);
      return signal;
    } catch (error) {
      console.error('Error handling MT5 signal:', error);
      throw error;
    }
  }

  async updateConnectionStatus(isConnected: boolean, metadata?: any) {
    try {
      await storage.updateMt5Connection({
        isConnected,
        metadata,
      });
    } catch (error) {
      console.error('Error updating MT5 connection status:', error);
    }
  }

  private startExitChecker() {
    // Check for signal exits every 30 seconds
    this.checkExitInterval = setInterval(async () => {
      await signalDetector.checkForExits();
    }, 30000);
  }

  async validateMT5Connection(): Promise<boolean> {
    try {
      const connection = await storage.getMt5Connection();
      if (!connection) return false;

      const lastHeartbeat = new Date(connection.lastHeartbeat);
      const now = new Date();
      const timeDiff = now.getTime() - lastHeartbeat.getTime();
      
      // Consider connected if heartbeat within last 2 minutes
      return timeDiff < 120000;
    } catch (error) {
      console.error('Error validating MT5 connection:', error);
      return false;
    }
  }

  destroy() {
    if (this.checkExitInterval) {
      clearInterval(this.checkExitInterval);
    }
  }
}

export const mt5IntegrationService = new MT5IntegrationService();
