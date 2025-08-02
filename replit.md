# Overview

Forex ATM V17 is a comprehensive forex trading dashboard that integrates with MetaTrader 5 (MT5) to provide real-time signal detection and analysis. The system replicates MetaTrader EMA crossover signals using a full-stack web application with live data processing, professional analytics, and WebSocket-based real-time updates.

The application serves as a bridge between MT5 trading platform and a modern web dashboard, allowing traders to monitor signals, analyze performance, and manage trading settings through an intuitive interface.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client-side is built with React and TypeScript, utilizing a modern component-based architecture:

- **UI Framework**: React with TypeScript for type safety
- **Styling**: Tailwind CSS with a custom dark trading theme and shadcn/ui components
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Charts**: Chart.js for trading charts and technical analysis visualization
- **Real-time Updates**: WebSocket connection for live signal updates and MT5 status

## Backend Architecture
The server-side follows a RESTful API design with WebSocket support:

- **Framework**: Express.js with TypeScript
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Real-time Communication**: WebSocket server for live updates
- **API Design**: RESTful endpoints for CRUD operations on signals, forex data, and settings
- **Services Layer**: Separated business logic for forex data processing and signal detection

## Database Design
PostgreSQL database with Drizzle ORM providing type-safe schema definitions:

- **signals**: Core trading signals with entry/exit prices, P&L tracking
- **forexData**: Real-time forex price data with OHLC values and EMA calculations  
- **mt5Connection**: MT5 connection status and metadata
- **emaSettings**: Configurable EMA parameters for signal detection
- **performanceStats**: Trading performance analytics and statistics

## Signal Detection System
Custom EMA crossover signal detection algorithm:

- **Technical Analysis**: 25/100 EMA crossover strategy implementation
- **Real-time Processing**: Live calculation of EMAs from incoming forex data
- **Signal Generation**: Automatic BUY/SELL signal creation based on crossover events
- **Risk Management**: Configurable stop-loss and target price calculations

## MT5 Integration Layer
Seamless integration with MetaTrader 5 platform:

- **WebRequest API**: HTTP endpoints for MT5 Expert Advisor communication
- **Data Synchronization**: Real-time forex data ingestion from MT5
- **Connection Monitoring**: Heartbeat system for MT5 connection status
- **Signal Relay**: Bidirectional signal communication between MT5 and web dashboard

# External Dependencies

## Database Services
- **Neon Database**: PostgreSQL-compatible serverless database using @neondatabase/serverless driver
- **Connection Pooling**: Built-in connection pooling for optimal database performance

## Development Tools
- **Vite**: Fast build tool and development server with HMR support
- **TypeScript**: Type safety across the entire application stack
- **Replit Integration**: Custom plugins for Replit development environment

## Trading Data Sources
- **Alpha Vantage API**: External forex data provider for historical and real-time market data
- **MetaTrader 5**: Primary trading platform integration for live signal generation

## UI Component Libraries
- **Radix UI**: Accessible and unstyled component primitives
- **Lucide React**: Icon library for consistent iconography
- **shadcn/ui**: Pre-built components following design system principles

## Real-time Communication
- **WebSocket**: Native WebSocket implementation for live updates
- **Session Management**: PostgreSQL session store with connect-pg-simple