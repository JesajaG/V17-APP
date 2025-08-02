//+------------------------------------------------------------------+
//|                                        GhettoForexATM_V17.mq5   |
//|                              Copyright 2024, Forex ATM Systems  |
//|                                   https://forex-atm-system.com  |
//+------------------------------------------------------------------+
#property copyright "Copyright 2024, Forex ATM Systems"
#property link      "https://forex-atm-system.com"
#property version   "17.00"
#property description "Forex ATM V17 - Professional EMA Crossover Signal Generator"
#property description "Connects to web dashboard via HTTP webhooks"
#property description "Supports 15-minute timeframe with 25/100 EMA strategy"

//--- Input parameters
input group "=== EMA Settings ==="
input int     InpFastEMA = 25;              // Fast EMA Period
input int     InpSlowEMA = 100;             // Slow EMA Period
input int     InpShift = -5;                // EMA Shift (bars back for confirmation)

input group "=== Webhook Settings ==="
input string  InpWebhookURL = "http://localhost:5000/api/mt5/signals";  // Webhook URL
input string  InpHeartbeatURL = "http://localhost:5000/api/mt5/heartbeat";  // Heartbeat URL
input bool    InpEnableWebhook = true;     // Enable Webhook Posting
input int     InpHeartbeatInterval = 30;   // Heartbeat Interval (seconds)

input group "=== Trading Settings ==="
input double  InpProfitTarget = 50.0;      // Profit Target (pips)
input double  InpStopLoss = 20.0;          // Stop Loss (pips)
input bool    InpAutoManagePositions = true; // Auto manage positions

input group "=== Notification Settings ==="
input bool    InpSendAlerts = true;        // Send MT5 Alerts
input bool    InpPrintToTerminal = true;   // Print to Terminal

//--- Global variables
datetime g_lastSignalTime = 0;
datetime g_lastHeartbeat = 0;
string g_currentPair;
double g_pipValue;
bool g_isWebRequestAllowed = false;

//+------------------------------------------------------------------+
//| Expert initialization function                                   |
//+------------------------------------------------------------------+
int OnInit()
{
    // Initialize global variables
    g_currentPair = _Symbol;
    g_pipValue = GetPipValue(g_currentPair);
    
    // Check if WebRequest is allowed
    g_isWebRequestAllowed = TerminalInfoInteger(TERMINAL_BUILD) >= 1425;
    
    if (InpPrintToTerminal)
    {
        Print("=== Forex ATM V17 Initialized ===");
        Print("Symbol: ", g_currentPair);
        Print("Timeframe: ", EnumToString((ENUM_TIMEFRAMES)Period()));
        Print("Fast EMA: ", InpFastEMA);
        Print("Slow EMA: ", InpSlowEMA);
        Print("Pip Value: ", g_pipValue);
        Print("Webhook URL: ", InpWebhookURL);
        Print("WebRequest Allowed: ", g_isWebRequestAllowed ? "Yes" : "No");
        
        if (!g_isWebRequestAllowed)
        {
            Print("WARNING: WebRequest is not allowed. Enable it in Tools->Options->Expert Advisors");
        }
    }
    
    // Send initial heartbeat
    SendHeartbeat();
    
    return(INIT_SUCCEEDED);
}

//+------------------------------------------------------------------+
//| Expert deinitialization function                                |
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
{
    if (InpPrintToTerminal)
    {
        Print("=== Forex ATM V17 Deinitialized ===");
        Print("Reason: ", reason);
    }
}

//+------------------------------------------------------------------+
//| Expert tick function                                             |
//+------------------------------------------------------------------+
void OnTick()
{
    // Only process on new bar for 15-minute timeframe
    if (Period() != PERIOD_M15)
    {
        if (InpPrintToTerminal && TimeCurrent() - g_lastSignalTime > 300)
        {
            Print("WARNING: This EA is optimized for M15 timeframe. Current: ", EnumToString((ENUM_TIMEFRAMES)Period()));
            g_lastSignalTime = TimeCurrent();
        }
        return;
    }
    
    // Check for new bar
    static datetime lastBarTime = 0;
    datetime currentBarTime = iTime(_Symbol, PERIOD_M15, 0);
    
    if (currentBarTime == lastBarTime)
        return;
        
    lastBarTime = currentBarTime;
    
    // Send heartbeat every interval
    if (TimeCurrent() - g_lastHeartbeat >= InpHeartbeatInterval)
    {
        SendHeartbeat();
    }
    
    // Check for EMA crossover signals
    CheckForSignals();
    
    // Manage existing positions if enabled
    if (InpAutoManagePositions)
    {
        ManagePositions();
    }
}

//+------------------------------------------------------------------+
//| Check for EMA crossover signals                                 |
//+------------------------------------------------------------------+
void CheckForSignals()
{
    /// Create EMA handles
int fastEMA_handle = iMA(_Symbol, PERIOD_M15, InpFastEMA, 0, MODE_EMA, PRICE_CLOSE);
int slowEMA_handle = iMA(_Symbol, PERIOD_M15, InpSlowEMA, 0, MODE_EMA, PRICE_CLOSE);

// Validate the handles
if (fastEMA_handle == INVALID_HANDLE || slowEMA_handle == INVALID_HANDLE)
{
   Print("Failed to create EMA handles");
   return;
}

// Declare EMA value variables and set defaults (safe fallback)
double fastEMA_current = 0.0;
double slowEMA_current = 0.0;
double fastEMA_previous = 0.0;
double slowEMA_previous = 0.0;

// Prepare buffers
double fastEMA_buffer[3];
double slowEMA_buffer[3];

// Copy values from buffers
if (
   CopyBuffer(fastEMA_handle, 0, 0, 3, fastEMA_buffer) > 0 &&
   CopyBuffer(slowEMA_handle, 0, 0, 3, slowEMA_buffer) > 0
)
{
   fastEMA_current = fastEMA_buffer[1];
   fastEMA_previous = fastEMA_buffer[2];
   slowEMA_current = slowEMA_buffer[1];
   slowEMA_previous = slowEMA_buffer[2];
}
else
{
   Print("Failed to copy EMA data");
   return;  // Avoid using uninitialized variables later
}

    // Check for invalid values
    if (fastEMA_current == 0 || slowEMA_current == 0 || fastEMA_previous == 0 || slowEMA_previous == 0)
    {
        if (InpPrintToTerminal)
            Print("ERROR: Invalid EMA values");
        return;
    }
    
    string signalType = "";
    double currentPrice = SymbolInfoDouble(_Symbol, SYMBOL_BID);
    
    // BUY Signal: Fast EMA crosses above Slow EMA
    if (fastEMA_current > slowEMA_current && fastEMA_previous <= slowEMA_previous)
    {
        signalType = "BUY";
        ProcessSignal(signalType, currentPrice, fastEMA_current, slowEMA_current);
    }
    // SELL Signal: Fast EMA crosses below Slow EMA
    else if (fastEMA_current < slowEMA_current && fastEMA_previous >= slowEMA_previous)
    {
        signalType = "SELL";
        currentPrice = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
        ProcessSignal(signalType, currentPrice, fastEMA_current, slowEMA_current);
    }
}

//+------------------------------------------------------------------+
//| Process detected signal                                         |
//+------------------------------------------------------------------+
void ProcessSignal(string type, double price, double fastEMA, double slowEMA)
{
    // Prevent duplicate signals within 5 minutes
    if (TimeCurrent() - g_lastSignalTime < 300)
        return;
        
    g_lastSignalTime = TimeCurrent();
    
    // Calculate target and stop loss
    double target, stopLoss;
    if (type == "BUY")
    {
        target = price + (InpProfitTarget * g_pipValue);
        stopLoss = price - (InpStopLoss * g_pipValue);
    }
    else
    {
        target = price - (InpProfitTarget * g_pipValue);
        stopLoss = price + (InpStopLoss * g_pipValue);
    }
    
    // Create signal data
    string signalJson = CreateSignalJSON(type, price, target, stopLoss, fastEMA, slowEMA);
    
    // Send to webhook
    if (InpEnableWebhook && g_isWebRequestAllowed)
    {
        SendSignalWebhook(signalJson);
    }
    
    // Send MT5 alert
    if (InpSendAlerts)
    {
        string alertMessage = StringFormat("Forex ATM V17: %s %s at %.5f (Target: %.5f, Stop: %.5f)", 
                                          type, _Symbol, price, target, stopLoss);
        Alert(alertMessage);
    }
    
    // Print to terminal
    if (InpPrintToTerminal)
    {
        Print("=== NEW SIGNAL DETECTED ===");
        Print("Type: ", type);
        Print("Symbol: ", _Symbol);
        Print("Price: ", DoubleToString(price, _Digits));
        Print("Target: ", DoubleToString(target, _Digits));
        Print("Stop Loss: ", DoubleToString(stopLoss, _Digits));
        Print("Fast EMA: ", DoubleToString(fastEMA, _Digits));
        Print("Slow EMA: ", DoubleToString(slowEMA, _Digits));
        Print("Time: ", TimeToString(TimeCurrent(), TIME_DATE|TIME_MINUTES));
    }
}

//+------------------------------------------------------------------+
//| Create JSON string for signal data                              |
//+------------------------------------------------------------------+
string CreateSignalJSON(string type, double price, double target, double stopLoss, double fastEMA, double slowEMA)
{
    string json = "{";
    json += "\"pair\":\"" + _Symbol + "\",";
    json += "\"type\":\"" + type + "\",";
    json += "\"entryPrice\":\"" + DoubleToString(price, _Digits) + "\",";
    json += "\"targetPrice\":\"" + DoubleToString(target, _Digits) + "\",";
    json += "\"stopLoss\":\"" + DoubleToString(stopLoss, _Digits) + "\",";
    json += "\"currentPrice\":\"" + DoubleToString(price, _Digits) + "\",";
    json += "\"timeframe\":\"15m\",";
    json += "\"ema25\":\"" + DoubleToString(fastEMA, _Digits) + "\",";
    json += "\"ema100\":\"" + DoubleToString(slowEMA, _Digits) + "\",";
    json += "\"source\":\"MT5\",";
    json += "\"isActive\":true,";
    json += "\"timestamp\":\"" + TimeToString(TimeCurrent(), TIME_DATE|TIME_MINUTES|TIME_SECONDS) + "\"";
    json += "}";
    
    return json;
}

//+------------------------------------------------------------------+
//| Send signal via webhook                                         |
//+------------------------------------------------------------------+
void SendSignalWebhook(string jsonData)
{
    char postData[];
    char resultData[];
    string headers = "Content-Type: application/json\r\n";
    int timeout = 5000;
    
    StringToCharArray(jsonData, postData, 0, StringLen(jsonData));
    
    int result = WebRequest("POST", InpWebhookURL, headers, timeout, postData, resultData, headers);
    
    if (result == 200)
    {
        if (InpPrintToTerminal)
            Print("✅ Signal sent to webhook successfully");
    }
    else
    {
        if (InpPrintToTerminal)
            Print("❌ Failed to send signal to webhook. HTTP Code: ", result);
            
        if (result == -1)
        {
            Print("ERROR: WebRequest failed. Check URL in allowed list (Tools->Options->Expert Advisors->Allow WebRequest)");
            Print("Add URL to allowed list: ", InpWebhookURL);
        }
    }
}

//+------------------------------------------------------------------+
//| Send heartbeat to maintain connection                           |
//+------------------------------------------------------------------+
void SendHeartbeat()
{
    g_lastHeartbeat = TimeCurrent();
    
    if (!InpEnableWebhook || !g_isWebRequestAllowed)
        return;
    
    // Create heartbeat JSON
    string heartbeatJson = "{";
    heartbeatJson += "\"isConnected\":true,";
    heartbeatJson += "\"accountNumber\":\"" + string(AccountInfoInteger(ACCOUNT_LOGIN)) + "\",";
    heartbeatJson += "\"serverName\":\"" + AccountInfoString(ACCOUNT_SERVER) + "\",";
    heartbeatJson += "\"symbol\":\"" + _Symbol + "\",";
    heartbeatJson += "\"timeframe\":\"" + EnumToString((ENUM_TIMEFRAMES)Period()) + "\",";
    heartbeatJson += "\"balance\":" + DoubleToString(AccountInfoDouble(ACCOUNT_BALANCE), 2) + ",";
    heartbeatJson += "\"equity\":" + DoubleToString(AccountInfoDouble(ACCOUNT_EQUITY), 2) + ",";
    heartbeatJson += "\"timestamp\":\"" + TimeToString(TimeCurrent(), TIME_DATE|TIME_MINUTES|TIME_SECONDS) + "\"";
    heartbeatJson += "}";
    
    char postData[];
    char resultData[];
    string headers = "Content-Type: application/json\r\n";
    int timeout = 5000;
    
    StringToCharArray(heartbeatJson, postData, 0, StringLen(heartbeatJson));
    
    int result = WebRequest("POST", InpHeartbeatURL, headers, timeout, postData, resultData, headers);
    
    if (InpPrintToTerminal && result != 200)
    {
        Print("⚠️ Heartbeat failed. HTTP Code: ", result);
    }
}

//+------------------------------------------------------------------+
//| Manage existing positions                                        |
//+------------------------------------------------------------------+
void ManagePositions()
{
    for (int i = PositionsTotal() - 1; i >= 0; i--)
    {
        if (PositionGetSymbol(i) != _Symbol)
            continue;
            
        ulong ticket = PositionGetInteger(POSITION_TICKET);
        double openPrice = PositionGetDouble(POSITION_PRICE_OPEN);
        double currentPrice = (PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY) ? 
                             SymbolInfoDouble(_Symbol, SYMBOL_BID) : SymbolInfoDouble(_Symbol, SYMBOL_ASK);
        
        ENUM_POSITION_TYPE posType = (ENUM_POSITION_TYPE)PositionGetInteger(POSITION_TYPE);
        
        // Calculate profit in pips
        double profitPips = 0;
        if (posType == POSITION_TYPE_BUY)
            profitPips = (currentPrice - openPrice) / g_pipValue;
        else
            profitPips = (openPrice - currentPrice) / g_pipValue;
        
        // Check for profit target
        if (profitPips >= InpProfitTarget)
        {
            ClosePosition(ticket, "Profit Target Reached: " + DoubleToString(profitPips, 1) + " pips");
        }
        // Check for stop loss
        else if (profitPips <= -InpStopLoss)
        {
            ClosePosition(ticket, "Stop Loss Hit: " + DoubleToString(profitPips, 1) + " pips");
        }
    }
}

//+------------------------------------------------------------------+
//| Close position                                                   |
//+------------------------------------------------------------------+
void ClosePosition(ulong ticket, string reason)
{
    MqlTradeRequest request;
    MqlTradeResult result;
    
    ZeroMemory(request);
    request.action = TRADE_ACTION_DEAL;
    request.position = ticket;
    request.symbol = _Symbol;
    request.volume = PositionGetDouble(POSITION_VOLUME);
    request.deviation = 10;
    request.magic = 0;
    
    if (PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY)
        request.type = ORDER_TYPE_SELL;
    else
        request.type = ORDER_TYPE_BUY;
        
    request.price = (request.type == ORDER_TYPE_SELL) ? 
                   SymbolInfoDouble(_Symbol, SYMBOL_BID) : SymbolInfoDouble(_Symbol, SYMBOL_ASK);
    
    if (OrderSend(request, result))
    {
        if (InpPrintToTerminal)
            Print("✅ Position closed: ", reason);
    }
    else
    {
        if (InpPrintToTerminal)
            Print("❌ Failed to close position: ", result.comment);
    }
}

//+------------------------------------------------------------------+
//| Get pip value for current symbol                                |
//+------------------------------------------------------------------+
double GetPipValue(string symbol)
{
    if (StringFind(symbol, "JPY") != -1)
        return 0.01;
    else
        return 0.0001;
}

//+------------------------------------------------------------------+
//| Timer function (optional for additional functionality)          |
//+------------------------------------------------------------------+
void OnTimer()
{
    // Can be used for additional scheduled tasks
    SendHeartbeat();
}

//+------------------------------------------------------------------+
//| Trade function (for position management events)                 |
//+------------------------------------------------------------------+
void OnTrade()
{
    // Handle trade events if needed
    if (InpPrintToTerminal)
    {
        Print("Trade event occurred at ", TimeToString(TimeCurrent(), TIME_DATE|TIME_MINUTES|TIME_SECONDS));
    }
}

//+------------------------------------------------------------------+
//| ChartEvent function                                              |
//+------------------------------------------------------------------+
void OnChartEvent(const int id, const long& lparam, const double& dparam, const string& sparam)
{
    // Handle chart events if needed
}
