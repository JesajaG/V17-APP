import { Router } from 'express';
import { marketDataService } from '../services/marketDataService';
import { z } from 'zod';

const router = Router();

// Validation schemas
const marketDataQuerySchema = z.object({
  symbol: z.string().min(1),
  category: z.enum(['forex', 'synthetic', 'stocks', 'indices', 'commodities']),
  timeframe: z.string().optional().default('5min')
});

// Get real-time market data for a specific instrument
router.get('/data', async (req, res) => {
  try {
    const { symbol, category, timeframe } = marketDataQuerySchema.parse(req.query);

    const marketData = await marketDataService.getMarketData(symbol, category, timeframe);
    
    res.json({
      success: true,
      data: marketData
    });
  } catch (error) {
    console.error('Market data API error:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Invalid query parameters',
        details: error.errors
      });
    }

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch market data',
      fallback: {
        symbol: req.query.symbol || 'UNKNOWN',
        data: [],
        timeframe: req.query.timeframe || '5min',
        lastUpdate: Date.now(),
        error: 'API service unavailable - please check your API keys'
      }
    });
  }
});

// Get multiple instruments data in batch
router.post('/batch', async (req, res) => {
  try {
    const requestSchema = z.object({
      instruments: z.array(z.object({
        symbol: z.string(),
        category: z.enum(['forex', 'synthetic', 'stocks', 'indices', 'commodities']),
        timeframe: z.string().optional().default('5min')
      }))
    });

    const { instruments } = requestSchema.parse(req.body);

    const promises = instruments.map(async (instrument) => {
      try {
        const data = await marketDataService.getMarketData(
          instrument.symbol, 
          instrument.category, 
          instrument.timeframe
        );
        return { success: true, ...data };
      } catch (error) {
        return {
          success: false,
          symbol: instrument.symbol,
          error: error instanceof Error ? error.message : 'Unknown error',
          data: [],
          timeframe: instrument.timeframe,
          lastUpdate: Date.now()
        };
      }
    });

    const results = await Promise.allSettled(promises);
    const marketDataResults = results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value;
      } else {
        return {
          symbol: instruments[index].symbol,
          success: false,
          error: 'Request failed',
          data: [],
          timeframe: instruments[index].timeframe,
          lastUpdate: Date.now()
        };
      }
    });

    res.json({
      success: true,
      results: marketDataResults
    });
  } catch (error) {
    console.error('Batch market data error:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Invalid request format',
        details: error.errors
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to fetch batch market data'
    });
  }
});

// Clear cache for specific symbol or all cache
router.delete('/cache', (req, res) => {
  try {
    const { symbol, timeframe } = req.query;
    
    marketDataService.clearCache(
      symbol as string | undefined, 
      timeframe as string | undefined
    );
    
    res.json({
      success: true,
      message: 'Cache cleared successfully'
    });
  } catch (error) {
    console.error('Cache clear error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to clear cache'
    });
  }
});

// Health check endpoint
router.get('/health', (req, res) => {
  const hasAlphaVantage = !!process.env.ALPHA_VANTAGE_API_KEY;
  const hasFCS = !!process.env.FCS_API_KEY;
  const hasPolygon = !!process.env.POLYGON_API_KEY;

  res.json({
    success: true,
    apis: {
      alphaVantage: hasAlphaVantage ? 'configured' : 'missing',
      fcs: hasFCS ? 'configured' : 'missing',
      polygon: hasPolygon ? 'configured' : 'missing'
    },
    status: (hasAlphaVantage || hasFCS || hasPolygon) ? 'ready' : 'requires_api_keys'
  });
});

export default router;