import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertSignalSchema, insertForexDataSchema, insertEmaSettingsSchema } from "@shared/schema";
import { z } from "zod";
import { fromZodError } from "zod-validation-error";
import instrumentsRouter from "./routes/instruments";


// WebSocket message types
interface WebSocketMessage {
  type: 'signal' | 'forex_data' | 'connection_status' | 'performance_update';
  data: any;
}

let wss: WebSocketServer;

// Broadcast to all connected WebSocket clients
function broadcastMessage(message: WebSocketMessage) {
  if (!wss) return;
  
  const messageStr = JSON.stringify(message);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(messageStr);
    }
  });
}

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // Initialize WebSocket server
  wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws) => {
    console.log('New WebSocket connection established');
    
    // Send initial data to new client
    sendInitialData(ws);

    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        await handleWebSocketMessage(ws, message);
      } catch (error) {
        console.error('Error handling WebSocket message:', error);
      }
    });

    ws.on('close', () => {
      console.log('WebSocket connection closed');
    });
  });

  // MT5 signal webhook endpoint
  app.post('/api/mt5/signals', async (req, res) => {
    try {
      const signalData = insertSignalSchema.parse(req.body);
      const signal = await storage.createSignal(signalData);
      
      // Broadcast new signal to all connected clients
      broadcastMessage({
        type: 'signal',
        data: signal
      });

      // Update MT5 connection status
      await storage.updateMt5Connection({
        isConnected: true
      });

      console.log('New MT5 signal received:', signal);
      res.json({ success: true, signal });
    } catch (error) {
      console.error('Error processing MT5 signal:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          error: 'Invalid signal data', 
          details: fromZodError(error).toString() 
        });
      }
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // MT5 forex data webhook endpoint
  app.post('/api/mt5/forex-data', async (req, res) => {
    try {
      const forexData = insertForexDataSchema.parse(req.body);
      const data = await storage.createForexData(forexData);
      
      // Broadcast forex data to all connected clients
      broadcastMessage({
        type: 'forex_data',
        data: data
      });

      res.json({ success: true, data });
    } catch (error) {
      console.error('Error processing forex data:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          error: 'Invalid forex data', 
          details: fromZodError(error).toString() 
        });
      }
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // MT5 heartbeat endpoint
  app.post('/api/mt5/heartbeat', async (req, res) => {
    try {
      const connectionData = {
        isConnected: true,
        accountNumber: req.body.accountNumber,
        serverName: req.body.serverName,
        metadata: req.body.metadata || {},
      };

      const connection = await storage.updateMt5Connection(connectionData);
      
      broadcastMessage({
        type: 'connection_status',
        data: connection
      });

      res.json({ success: true, connection });
    } catch (error) {
      console.error('Error updating MT5 heartbeat:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get active signals
  app.get('/api/signals/active', async (req, res) => {
    try {
      const signals = await storage.getActiveSignals();
      res.json(signals);
    } catch (error) {
      console.error('Error fetching active signals:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get signal history
  app.get('/api/signals/history', async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 100;
      const offset = parseInt(req.query.offset as string) || 0;
      const signals = await storage.getSignalHistory(limit, offset);
      res.json(signals);
    } catch (error) {
      console.error('Error fetching signal history:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get today's signals
  app.get('/api/signals/today', async (req, res) => {
    try {
      const signals = await storage.getTodaysSignals();
      res.json(signals);
    } catch (error) {
      console.error('Error fetching today\'s signals:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Close signal endpoint
  app.post('/api/signals/:id/close', async (req, res) => {
    try {
      const { id } = req.params;
      const { exitPrice, result, pips, pnl } = req.body;
      
      const signal = await storage.closeSignal(id, exitPrice, result, pips, pnl);
      if (!signal) {
        return res.status(404).json({ error: 'Signal not found' });
      }

      broadcastMessage({
        type: 'signal',
        data: signal
      });

      res.json(signal);
    } catch (error) {
      console.error('Error closing signal:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get EMA settings
  app.get('/api/settings/ema', async (req, res) => {
    try {
      const settings = await storage.getEmaSettings();
      res.json(settings || { fastPeriod: 25, slowPeriod: 100, shift: -5 });
    } catch (error) {
      console.error('Error fetching EMA settings:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Update EMA settings
  app.post('/api/settings/ema', async (req, res) => {
    try {
      const settingsData = insertEmaSettingsSchema.parse(req.body);
      const settings = await storage.updateEmaSettings(settingsData);
      res.json(settings);
    } catch (error) {
      console.error('Error updating EMA settings:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          error: 'Invalid settings data', 
          details: fromZodError(error).toString() 
        });
      }
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get performance stats
  app.get('/api/performance/stats', async (req, res) => {
    try {
      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;
      const stats = await storage.getPerformanceStats(startDate, endDate);
      res.json(stats);
    } catch (error) {
      console.error('Error fetching performance stats:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get MT5 connection status
  app.get('/api/mt5/status', async (req, res) => {
    try {
      const connection = await storage.getMt5Connection();
      
      // Check if connection is recent (within last 60 seconds)
      const isConnected = connection && 
        connection.lastHeartbeat && 
        (Date.now() - new Date(connection.lastHeartbeat).getTime()) < 60000;

      res.json({ 
        isConnected: !!isConnected,
        lastHeartbeat: connection?.lastHeartbeat,
        accountNumber: connection?.accountNumber,
        serverName: connection?.serverName
      });
    } catch (error) {
      console.error('Error fetching MT5 status:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });



  // Add instruments routes
  app.use('/api/instruments', instrumentsRouter);

  // Add market data routes
  app.get('/api/market-data/data', async (req, res) => {
    try {
      const { symbol, category, timeframe = '5min' } = req.query;
      
      if (!symbol || !category) {
        return res.status(400).json({
          success: false,
          error: 'Missing required parameters: symbol and category'
        });
      }

      // Simple market data simulation for now - will be replaced with real API calls
      const mockData = {
        symbol: symbol as string,
        data: Array.from({ length: 50 }, (_, i) => {
          const basePrice = 1.1000 + Math.random() * 0.01;
          const variation = (Math.random() - 0.5) * 0.001;
          return {
            timestamp: Date.now() - (50 - i) * 60000,
            open: basePrice + variation,
            high: basePrice + variation + Math.random() * 0.0005,
            low: basePrice + variation - Math.random() * 0.0005,
            close: basePrice + variation + (Math.random() - 0.5) * 0.0003,
            volume: Math.floor(Math.random() * 1000000)
          };
        }),
        timeframe: timeframe as string,
        lastUpdate: Date.now()
      };

      res.json({
        success: true,
        data: mockData
      });
    } catch (error) {
      console.error('Market data error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch market data'
      });
    }
  });

  return httpServer;
}

async function sendInitialData(ws: WebSocket) {
  try {
    // Send active signals
    const activeSignals = await storage.getActiveSignals();
    ws.send(JSON.stringify({
      type: 'signal',
      data: activeSignals
    }));

    // Send MT5 connection status
    const connection = await storage.getMt5Connection();
    ws.send(JSON.stringify({
      type: 'connection_status',
      data: connection
    }));

    // Send EMA settings
    const emaSettings = await storage.getEmaSettings();
    ws.send(JSON.stringify({
      type: 'settings',
      data: { ema: emaSettings }
    }));
  } catch (error) {
    console.error('Error sending initial data:', error);
  }
}

async function handleWebSocketMessage(ws: WebSocket, message: any) {
  switch (message.type) {
    case 'subscribe':
      // Client subscription handling
      break;
    case 'ping':
      ws.send(JSON.stringify({ type: 'pong' }));
      break;
    default:
      console.log('Unknown WebSocket message type:', message.type);
  }
}
