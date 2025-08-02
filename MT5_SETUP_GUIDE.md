# MT5 Setup Guide - Forex ATM V17

This guide will help you set up the Forex ATM V17 system to connect your MetaTrader 5 platform with the web dashboard for live signal detection and analysis.

## 📋 Prerequisites

- MetaTrader 5 platform installed and running
- Active trading account (demo or live)
- Web dashboard running (Node.js backend + React frontend)
- Stable internet connection

## 🔧 Step 1: Install the Expert Advisor

### 1.1 Copy the EA File
1. Locate your MT5 data folder:
   - Open MT5
   - Go to **File** → **Open Data Folder**
   - Navigate to `MQL5/Experts/`

2. Copy `GhettoForexATM_V17.mq5` to the `Experts` folder

### 1.2 Compile the EA
1. In MT5, open **MetaEditor** (F4 or Tools → MetaQuotes Language Editor)
2. Open the file: `Experts/GhettoForexATM_V17.mq5`
3. Click **Compile** (F7) or press the compile button
4. Ensure compilation is successful (no errors in the Toolbox)

## 🌐 Step 2: Configure WebRequest URLs

### 2.1 Enable WebRequest
1. In MT5, go to **Tools** → **Options**
2. Click on **Expert Advisors** tab
3. Check **Allow WebRequest for listed URL**
4. Add your server URLs to the allowed list:
   ```
   http://localhost:5000/api/mt5/signals
   http://localhost:5000/api/mt5/heartbeat
   ```
   
   **For deployed applications, use your actual domain:**
   ```
   https://your-domain.com/api/mt5/signals
   https://your-domain.com/api/mt5/heartbeat
   ```

### 2.2 Enable Automated Trading
1. In MT5, go to **Tools** → **Options**
2. Click on **Expert Advisors** tab
3. Check **Allow automated trading**
4. Check **Allow DLL imports** (if needed)

## 📊 Step 3: Attach EA to Chart

### 3.1 Open the Correct Chart
1. Open a **15-minute (M15)** chart for your desired currency pair
2. Recommended pairs: EUR/USD, GBP/USD, USD/JPY, AUD/USD, USD/CAD

### 3.2 Attach the Expert Advisor
1. In the **Navigator** panel, expand **Expert Advisors**
2. Drag `GhettoForexATM_V17` onto your M15 chart
3. The EA configuration dialog will appear

### 3.3 Configure EA Parameters

#### EMA Settings
