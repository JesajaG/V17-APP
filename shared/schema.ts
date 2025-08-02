import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, decimal, timestamp, boolean, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const signals = pgTable("signals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  pair: text("pair").notNull(),
  type: text("type").notNull(), // 'BUY' | 'SELL'
  entryPrice: decimal("entry_price", { precision: 10, scale: 5 }).notNull(),
  exitPrice: decimal("exit_price", { precision: 10, scale: 5 }),
  currentPrice: decimal("current_price", { precision: 10, scale: 5 }),
  targetPrice: decimal("target_price", { precision: 10, scale: 5 }),
  stopLoss: decimal("stop_loss", { precision: 10, scale: 5 }),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
  exitTimestamp: timestamp("exit_timestamp"),
  result: text("result"), // 'WIN' | 'LOSS'
  pips: decimal("pips", { precision: 10, scale: 2 }),
  pnl: decimal("pnl", { precision: 10, scale: 2 }),
  isActive: boolean("is_active").notNull().default(true),
  timeframe: text("timeframe").notNull().default('15m'),
  ema25: decimal("ema25", { precision: 10, scale: 5 }),
  ema100: decimal("ema100", { precision: 10, scale: 5 }),
  source: text("source").notNull().default('MT5'), // 'MT5' | 'API'
  instrumentType: text("instrument_type").notNull().default('forex'), // 'forex' | 'synthetic' | 'indices' | 'commodities'
  lotSize: decimal("lot_size", { precision: 10, scale: 2 }).notNull().default('0.01'),
  metadata: jsonb("metadata"),
});

export const forexData = pgTable("forex_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  pair: text("pair").notNull(),
  price: decimal("price", { precision: 10, scale: 5 }).notNull(),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
  timeframe: text("timeframe").notNull(),
  high: decimal("high", { precision: 10, scale: 5 }),
  low: decimal("low", { precision: 10, scale: 5 }),
  open: decimal("open", { precision: 10, scale: 5 }),
  close: decimal("close", { precision: 10, scale: 5 }),
  volume: integer("volume"),
  ema25: decimal("ema25", { precision: 10, scale: 5 }),
  ema100: decimal("ema100", { precision: 10, scale: 5 }),
  source: text("source").notNull().default('MT5'),
  instrumentType: text("instrument_type").notNull().default('forex'),
});

export const mt5Connection = pgTable("mt5_connection", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  isConnected: boolean("is_connected").notNull().default(false),
  lastHeartbeat: timestamp("last_heartbeat").notNull().defaultNow(),
  connectionString: text("connection_string"),
  accountNumber: text("account_number"),
  serverName: text("server_name"),
  metadata: jsonb("metadata"),
});

export const emaSettings = pgTable("ema_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fastPeriod: integer("fast_period").notNull().default(25),
  slowPeriod: integer("slow_period").notNull().default(100),
  shift: integer("shift").notNull().default(-5),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const performanceStats = pgTable("performance_stats", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: timestamp("date").notNull().defaultNow(),
  totalTrades: integer("total_trades").notNull().default(0),
  winningTrades: integer("winning_trades").notNull().default(0),
  losingTrades: integer("losing_trades").notNull().default(0),
  totalPips: decimal("total_pips", { precision: 10, scale: 2 }).notNull().default('0'),
  totalPnl: decimal("total_pnl", { precision: 10, scale: 2 }).notNull().default('0'),
  winRate: decimal("win_rate", { precision: 5, scale: 2 }).notNull().default('0'),
  avgPips: decimal("avg_pips", { precision: 10, scale: 2 }).notNull().default('0'),
  maxDrawdown: decimal("max_drawdown", { precision: 10, scale: 2 }).notNull().default('0'),
  metadata: jsonb("metadata"),
});

// Relations
export const signalsRelations = relations(signals, ({ one }) => ({
  forexData: one(forexData, {
    fields: [signals.pair],
    references: [forexData.pair],
  }),
}));

export const forexDataRelations = relations(forexData, ({ many }) => ({
  signals: many(signals),
}));

// Add user instruments table
export const userInstruments = pgTable("user_instruments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).default('default'),
  symbol: text("symbol").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  isFavorite: boolean("is_favorite").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertSignalSchema = createInsertSchema(signals).omit({
  id: true,
  timestamp: true,
});

export const insertForexDataSchema = createInsertSchema(forexData).omit({
  id: true,
  timestamp: true,
});

export const insertMt5ConnectionSchema = createInsertSchema(mt5Connection).omit({
  id: true,
  lastHeartbeat: true,
});

export const insertEmaSettingsSchema = createInsertSchema(emaSettings).omit({
  id: true,
  createdAt: true,
});

export const insertPerformanceStatsSchema = createInsertSchema(performanceStats).omit({
  id: true,
  date: true,
});

export const insertUserInstrumentSchema = createInsertSchema(userInstruments).omit({
  id: true,
  createdAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type Signal = typeof signals.$inferSelect;
export type ForexData = typeof forexData.$inferSelect;
export type Mt5Connection = typeof mt5Connection.$inferSelect;
export type EmaSettings = typeof emaSettings.$inferSelect;
export type PerformanceStats = typeof performanceStats.$inferSelect;
export type UserInstrument = typeof userInstruments.$inferSelect;

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertSignal = z.infer<typeof insertSignalSchema>;
export type InsertForexData = z.infer<typeof insertForexDataSchema>;
export type InsertMt5Connection = z.infer<typeof insertMt5ConnectionSchema>;
export type InsertEmaSettings = z.infer<typeof insertEmaSettingsSchema>;
export type InsertPerformanceStats = z.infer<typeof insertPerformanceStatsSchema>;
export type InsertUserInstrument = z.infer<typeof insertUserInstrumentSchema>;
