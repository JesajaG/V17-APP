import { 
  signals, 
  forexData, 
  mt5Connection, 
  emaSettings, 
  performanceStats,
  type Signal, 
  type InsertSignal,
  type ForexData,
  type InsertForexData,
  type Mt5Connection,
  type InsertMt5Connection,
  type EmaSettings,
  type InsertEmaSettings,
  type PerformanceStats,
  type InsertPerformanceStats,
  type User, 
  type InsertUser 
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte, sql } from "drizzle-orm";

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Signal management
  createSignal(signal: InsertSignal): Promise<Signal>;
  getSignal(id: string): Promise<Signal | undefined>;
  getActiveSignals(): Promise<Signal[]>;
  getSignalHistory(limit?: number, offset?: number): Promise<Signal[]>;
  updateSignal(id: string, updates: Partial<InsertSignal>): Promise<Signal | undefined>;
  closeSignal(id: string, exitPrice: string, result: 'WIN' | 'LOSS', pips: string, pnl: string): Promise<Signal | undefined>;
  getTodaysSignals(): Promise<Signal[]>;

  // Forex data management
  createForexData(data: InsertForexData): Promise<ForexData>;
  getLatestForexData(pair: string, timeframe: string): Promise<ForexData | undefined>;
  getForexDataHistory(pair: string, timeframe: string, limit?: number): Promise<ForexData[]>;

  // MT5 connection management
  updateMt5Connection(data: InsertMt5Connection): Promise<Mt5Connection>;
  getMt5Connection(): Promise<Mt5Connection | undefined>;

  // EMA settings management
  getEmaSettings(): Promise<EmaSettings | undefined>;
  updateEmaSettings(settings: InsertEmaSettings): Promise<EmaSettings>;

  // Performance stats
  getPerformanceStats(startDate?: Date, endDate?: Date): Promise<PerformanceStats[]>;
  updatePerformanceStats(stats: InsertPerformanceStats): Promise<PerformanceStats>;
  calculateDailyStats(date: Date): Promise<PerformanceStats>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const users = await import("@shared/schema").then(m => m.users);
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const users = await import("@shared/schema").then(m => m.users);
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const users = await import("@shared/schema").then(m => m.users);
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async createSignal(signal: InsertSignal): Promise<Signal> {
    const [newSignal] = await db.insert(signals).values(signal).returning();
    return newSignal;
  }

  async getSignal(id: string): Promise<Signal | undefined> {
    const [signal] = await db.select().from(signals).where(eq(signals.id, id));
    return signal || undefined;
  }

  async getActiveSignals(): Promise<Signal[]> {
    return await db.select().from(signals)
      .where(eq(signals.isActive, true))
      .orderBy(desc(signals.timestamp));
  }

  async getSignalHistory(limit = 100, offset = 0): Promise<Signal[]> {
    return await db.select().from(signals)
      .orderBy(desc(signals.timestamp))
      .limit(limit)
      .offset(offset);
  }

  async updateSignal(id: string, updates: Partial<InsertSignal>): Promise<Signal | undefined> {
    const [updated] = await db.update(signals)
      .set(updates)
      .where(eq(signals.id, id))
      .returning();
    return updated || undefined;
  }

  async closeSignal(id: string, exitPrice: string, result: 'WIN' | 'LOSS', pips: string, pnl: string): Promise<Signal | undefined> {
    const [updated] = await db.update(signals)
      .set({
        exitPrice,
        result,
        pips,
        pnl,
        isActive: false,
        exitTimestamp: new Date(),
      })
      .where(eq(signals.id, id))
      .returning();
    return updated || undefined;
  }

  async getTodaysSignals(): Promise<Signal[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return await db.select().from(signals)
      .where(and(
        gte(signals.timestamp, today),
        lte(signals.timestamp, tomorrow)
      ))
      .orderBy(desc(signals.timestamp));
  }

  async createForexData(data: InsertForexData): Promise<ForexData> {
    const [newData] = await db.insert(forexData).values(data).returning();
    return newData;
  }

  async getLatestForexData(pair: string, timeframe: string): Promise<ForexData | undefined> {
    const [data] = await db.select().from(forexData)
      .where(and(
        eq(forexData.pair, pair),
        eq(forexData.timeframe, timeframe)
      ))
      .orderBy(desc(forexData.timestamp))
      .limit(1);
    return data || undefined;
  }

  async getForexDataHistory(pair: string, timeframe: string, limit = 100): Promise<ForexData[]> {
    return await db.select().from(forexData)
      .where(and(
        eq(forexData.pair, pair),
        eq(forexData.timeframe, timeframe)
      ))
      .orderBy(desc(forexData.timestamp))
      .limit(limit);
  }

  async updateMt5Connection(data: InsertMt5Connection): Promise<Mt5Connection> {
    // First try to update existing connection
    const existing = await this.getMt5Connection();
    if (existing) {
      const [updated] = await db.update(mt5Connection)
        .set({ ...data, lastHeartbeat: new Date() })
        .where(eq(mt5Connection.id, existing.id))
        .returning();
      return updated;
    } else {
      // Create new connection record
      const [newConnection] = await db.insert(mt5Connection)
        .values({ ...data, lastHeartbeat: new Date() })
        .returning();
      return newConnection;
    }
  }

  async getMt5Connection(): Promise<Mt5Connection | undefined> {
    const [connection] = await db.select().from(mt5Connection)
      .orderBy(desc(mt5Connection.lastHeartbeat))
      .limit(1);
    return connection || undefined;
  }

  async getEmaSettings(): Promise<EmaSettings | undefined> {
    const [settings] = await db.select().from(emaSettings)
      .where(eq(emaSettings.isActive, true))
      .orderBy(desc(emaSettings.createdAt))
      .limit(1);
    return settings || undefined;
  }

  async updateEmaSettings(settings: InsertEmaSettings): Promise<EmaSettings> {
    // Deactivate old settings
    await db.update(emaSettings)
      .set({ isActive: false })
      .where(eq(emaSettings.isActive, true));

    // Create new settings
    const [newSettings] = await db.insert(emaSettings)
      .values({ ...settings, isActive: true })
      .returning();
    return newSettings;
  }

  async getPerformanceStats(startDate?: Date, endDate?: Date): Promise<PerformanceStats[]> {
    let query = db.select().from(performanceStats);
    
    if (startDate && endDate) {
      query = query.where(and(
        gte(performanceStats.date, startDate),
        lte(performanceStats.date, endDate)
      )) as typeof query;
    }
    
    return await query.orderBy(desc(performanceStats.date));
  }

  async updatePerformanceStats(stats: InsertPerformanceStats): Promise<PerformanceStats> {
    const [newStats] = await db.insert(performanceStats).values(stats).returning();
    return newStats;
  }

  async calculateDailyStats(date: Date): Promise<PerformanceStats> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const daySignals = await db.select().from(signals)
      .where(and(
        gte(signals.timestamp, startOfDay),
        lte(signals.timestamp, endOfDay),
        eq(signals.isActive, false)
      ));

    const totalTrades = daySignals.length;
    const winningTrades = daySignals.filter(s => s.result === 'WIN').length;
    const losingTrades = daySignals.filter(s => s.result === 'LOSS').length;
    const totalPips = daySignals.reduce((sum, s) => sum + parseFloat(s.pips || '0'), 0);
    const totalPnl = daySignals.reduce((sum, s) => sum + parseFloat(s.pnl || '0'), 0);
    const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;
    const avgPips = totalTrades > 0 ? totalPips / totalTrades : 0;

    const stats: InsertPerformanceStats = {
      totalTrades,
      winningTrades,
      losingTrades,
      totalPips: totalPips.toString(),
      totalPnl: totalPnl.toString(),
      winRate: winRate.toString(),
      avgPips: avgPips.toString(),
      maxDrawdown: '0', // TODO: Calculate actual drawdown
    };

    return await this.updatePerformanceStats(stats);
  }
}

export const storage = new DatabaseStorage();
