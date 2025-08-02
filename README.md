# Forex ATM V17 - Complete Trading Dashboard

A comprehensive forex trading system that integrates MetaTrader 5 with a professional web dashboard for real-time signal detection and analysis.

## 🎯 Overview

Forex ATM V17 is a full-stack trading application that bridges MT5 and a modern web interface, allowing traders to:

- **Monitor live signals** with EMA crossover strategy (25/100 EMA)
- **Track performance** with detailed analytics and P&L calculations
- **Manage trades** through a professional dark-themed dashboard
- **Export data** to CSV for analysis
- **Real-time updates** via WebSocket connections

## 🏗️ Architecture

### Frontend (React + TypeScript)
- Professional dark trading theme
- Real-time signal panels with P&L tracking
- Interactive charts with EMA overlays
- Performance metrics and statistics
- WebSocket integration for live updates

### Backend (Node.js + Express)
- RESTful API with WebSocket support
- PostgreSQL database with Drizzle ORM
- MT5 integration via HTTP webhooks
- Signal detection algorithms
- Real-time forex data processing

### MT5 Integration
- Complete Expert Advisor (GhettoForexATM_V17.mq5)
- EMA crossover strategy implementation
- HTTP webhook communication
- Heartbeat monitoring system

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- PostgreSQL database
- MetaTrader 5 platform

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up database:**
   ```bash
   npm run db:push
   ```

3. **Start the application:**
   ```bash
   npm run dev
   ```

4. **Install MT5 EA:**
   - Copy `mt5/GhettoForexATM_V17.mq5` to MT5 Experts folder
   - Follow the detailed setup guide in `MT5_SETUP_GUIDE.md`

## 📊 Features

### Trading System
- ✅ EMA crossover signal detection (25/100 EMA on 15-minute timeframe)
- ✅ Real-time signal generation and management
- ✅ Automatic profit/loss calculation
- ✅ Risk management with stop loss and target prices

### Dashboard Interface
- ✅ Professional dark trading theme
- ✅ Live signal panels with P&L tracking
- ✅ Interactive trading charts with EMA overlays
- ✅ Performance metrics and statistics
- ✅ Signal history with CSV export
- ✅ Real-time MT5 connection status

### Backend Services
- ✅ WebSocket server for real-time updates
- ✅ PostgreSQL database with comprehensive schema
- ✅ RESTful API for all trading operations
- ✅ MT5 webhook integration endpoints
- ✅ Signal detection and management services

## 🔧 Configuration

### Environment Variables
Create a `.env` file with:
```env
DATABASE_URL=postgresql://username:password@localhost:5432/forex_atm_v17
NODE_ENV=development
PORT=5000
```

### MT5 EA Parameters
- **Fast EMA Period:** 25
- **Slow EMA Period:** 100
- **Profit Target:** 50 pips
- **Stop Loss:** 20 pips
- **Webhook URL:** http://localhost:5000/api/mt5/signals

## 📁 Project Structure

```
forex-atm-v17/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # UI components
│   │   ├── hooks/          # Custom React hooks
│   │   ├── lib/            # Utilities and helpers
│   │   └── pages/          # Application pages
├── server/                 # Node.js backend
│   ├── services/           # Business logic services
│   ├── db.ts              # Database connection
│   ├── routes.ts          # API routes
│   └── storage.ts         # Data access layer
├── shared/                 # Shared types and schemas
│   └── schema.ts          # Database schema
├── mt5/                   # MetaTrader 5 files
│   └── GhettoForexATM_V17.mq5  # Expert Advisor
├── MT5_SETUP_GUIDE.md     # Detailed MT5 setup instructions
└── README.md              # This file
```

## 🔌 API Endpoints

### Signals
- `GET /api/signals/active` - Get active signals
- `GET /api/signals/history` - Get signal history
- `GET /api/signals/today` - Get today's signals
- `POST /api/signals/:id/close` - Close a signal

### MT5 Integration
- `POST /api/mt5/signals` - Receive signals from MT5
- `POST /api/mt5/heartbeat` - MT5 heartbeat endpoint
- `GET /api/mt5/status` - Get MT5 connection status

### Settings
- `GET /api/settings/ema` - Get EMA settings
- `POST /api/settings/ema` - Update EMA settings

## 📈 Trading Strategy

The system uses a proven EMA crossover strategy:

1. **Signal Detection:** 25 EMA crosses above/below 100 EMA
2. **Timeframe:** 15-minute charts for optimal signal frequency
3. **Risk Management:** 50 pip target, 20 pip stop loss
4. **Confirmation:** Uses -5 bar shift for signal confirmation

## 🛠️ Development

### Database Migrations
```bash
npm run db:push
```

### Type Checking
```bash
npm run check
```

### Building for Production
```bash
npm run build
npm start
```

## 📋 Support

For setup assistance or technical support, refer to:
- `MT5_SETUP_GUIDE.md` - Complete MT5 installation guide
- Database schema documentation in `shared/schema.ts`
- API documentation in route files

## 📄 License

Copyright 2024, Forex ATM Systems. All rights reserved.

---

**Built with:** React, TypeScript, Node.js, PostgreSQL, MetaTrader 5