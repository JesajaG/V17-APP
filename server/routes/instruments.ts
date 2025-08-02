import { Router } from 'express';
import { db } from '../db';
import { userInstruments, insertUserInstrumentSchema } from '../../shared/schema';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';

const router = Router();

// Get user's selected instruments
router.get('/', async (req, res) => {
  try {
    const userId = 'default'; // For now, using default user
    const instruments = await db
      .select()
      .from(userInstruments)
      .where(eq(userInstruments.userId, userId));
    
    res.json(instruments);
  } catch (error) {
    console.error('Error fetching user instruments:', error);
    res.status(500).json({ error: 'Failed to fetch instruments' });
  }
});

// Add instrument to user's watchlist
router.post('/', async (req, res) => {
  try {
    const userId = 'default'; // For now, using default user
    const { symbol, isFavorite = false } = req.body;
    
    if (!symbol) {
      return res.status(400).json({ error: 'Symbol is required' });
    }

    // Check if already exists
    const existing = await db
      .select()
      .from(userInstruments)
      .where(
        and(
          eq(userInstruments.userId, userId),
          eq(userInstruments.symbol, symbol)
        )
      );

    if (existing.length > 0) {
      // Update existing
      const updated = await db
        .update(userInstruments)
        .set({ 
          isActive: true,
          isFavorite: isFavorite || existing[0].isFavorite
        })
        .where(
          and(
            eq(userInstruments.userId, userId),
            eq(userInstruments.symbol, symbol)
          )
        )
        .returning();
      
      res.json(updated[0]);
    } else {
      // Create new
      const newInstrument = await db
        .insert(userInstruments)
        .values({
          userId,
          symbol,
          isActive: true,
          isFavorite
        })
        .returning();
      
      res.json(newInstrument[0]);
    }
  } catch (error) {
    console.error('Error adding instrument:', error);
    res.status(500).json({ error: 'Failed to add instrument' });
  }
});

// Remove instrument from user's watchlist
router.delete('/:symbol', async (req, res) => {
  try {
    const userId = 'default'; // For now, using default user
    const { symbol } = req.params;
    
    const deleted = await db
      .update(userInstruments)
      .set({ isActive: false })
      .where(
        and(
          eq(userInstruments.userId, userId),
          eq(userInstruments.symbol, symbol)
        )
      )
      .returning();
    
    if (deleted.length === 0) {
      return res.status(404).json({ error: 'Instrument not found' });
    }
    
    res.json({ message: 'Instrument removed', instrument: deleted[0] });
  } catch (error) {
    console.error('Error removing instrument:', error);
    res.status(500).json({ error: 'Failed to remove instrument' });
  }
});

// Toggle favorite status
router.patch('/:symbol/favorite', async (req, res) => {
  try {
    const userId = 'default'; // For now, using default user
    const { symbol } = req.params;
    const { isFavorite } = req.body;
    
    const updated = await db
      .update(userInstruments)
      .set({ isFavorite })
      .where(
        and(
          eq(userInstruments.userId, userId),
          eq(userInstruments.symbol, symbol)
        )
      )
      .returning();
    
    if (updated.length === 0) {
      return res.status(404).json({ error: 'Instrument not found' });
    }
    
    res.json(updated[0]);
  } catch (error) {
    console.error('Error updating favorite status:', error);
    res.status(500).json({ error: 'Failed to update favorite status' });
  }
});

// Get available instruments (static list)
router.get('/available', async (req, res) => {
  try {
    const instruments = [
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
    
    res.json(instruments);
  } catch (error) {
    console.error('Error fetching available instruments:', error);
    res.status(500).json({ error: 'Failed to fetch available instruments' });
  }
});

export default router;