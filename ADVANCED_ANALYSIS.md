# 高级股票分析功能 - 2026年2月1日

## 📊 技术指标计算

### 移动平均线 (MA)
```javascript
function calculateMA(data, period) {
    const prices = data.slice(-period);
    const sum = prices.reduce((a, b) => a + b, 0);
    return sum / period;
}

// 使用示例
const ma20 = calculateMA(historicalPrices, 20);
const ma50 = calculateMA(historicalPrices, 50);
```

### RSI (相对强弱指数)
```javascript
function calculateRSI(prices, period = 14) {
    let gains = 0;
    let losses = 0;
    
    for (let i = 1; i < prices.length; i++) {
        const change = prices[i] - prices[i - 1];
        if (change > 0) gains += change;
        else losses -= change;
    }
    
    const avgGain = gains / period;
    const avgLoss = losses / period;
    const rs = avgGain / avgLoss;
    
    return 100 - (100 / (1 + rs));
}
```

### MACD (移动平均收敛散度)
```javascript
function calculateMACD(prices, fastPeriod = 12, slowPeriod = 26, signalPeriod = 9) {
    const emaFast = calculateEMA(prices, fastPeriod);
    const emaSlow = calculateEMA(prices, slowPeriod);
    const macdLine = emaFast - emaSlow;
    const signalLine = calculateEMA(macdLine.slice(-signalPeriod), signalPeriod);
    const histogram = macdLine - signalLine;
    
    return { macdLine, signalLine, histogram };
}
```

### 布林带 (Bollinger Bands)
```javascript
function calculateBollingerBands(prices, period = 20, stdDev = 2) {
    const ma = calculateMA(prices, period);
    const squaredDiffs = prices.slice(-period).map(p => Math.pow(p - ma, 2));
    const std = Math.sqrt(squaredDiffs.reduce((a, b) => a + b, 0) / period);
    
    return {
        upper: ma + (std * stdDev),
        middle: ma,
        lower: ma - (std * stdDev)
    };
}
```

---

## 🎯 选股策略

### 策略1: 价值投资
筛选条件:
- P/E < 15
- P/B < 1.5
- 股息率 > 3%
- 营收增长 > 5%

### 策略2: 成长投资
筛选条件:
- 营收增长 > 20%
- 毛利率 > 50%
- ROE > 15%
- 自由现金流为正

### 策略3: 动量策略
筛选条件:
- 20日涨幅 > 10%
- 50日涨幅 > 20%
- 成交量高于平均水平
- 相对强弱指数 < 70

### 策略4: 低波动策略
筛选条件:
- Beta < 1
- 历史波动率 < 20%
- 夏普比率 > 1
- 最大回撤 < 15%

---

## 📈 风险指标

### VaR (在险价值)
```javascript
function calculateVaR(returns, confidence = 0.95) {
    const sorted = [...returns].sort((a, b) => a - b);
    const index = Math.floor((1 - confidence) * sorted.length);
    return sorted[index];
}

// 示例: 95% VaR - 95%的情况下，单日损失不会超过这个值
const dailyVaR = calculateVaR(dailyReturns, 0.95);
```

### 最大回撤
```javascript
function calculateMaxDrawdown(prices) {
    let maxDrawdown = 0;
    let peak = prices[0];
    
    for (const price of prices) {
        if (price > peak) peak = price;
        const drawdown = (peak - price) / peak;
        maxDrawdown = Math.max(maxDrawdown, drawdown);
    }
    
    return maxDrawdown;
}
```

### 夏普比率
```javascript
function calculateSharpeRatio(returns, riskFreeRate = 0.02) {
    const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
    const std = calculateStandardDeviation(returns);
    const excessReturn = avgReturn - (riskFreeRate / 252);
    return excessReturn / std;
}
```

---

## 🤖 机器学习预测

### 简单线性回归
```javascript
function linearRegression(data) {
    const n = data.length;
    const sumX = data.reduce((sum, _, i) => sum + i, 0);
    const sumY = data.reduce((sum, y) => sum + y, 0);
    const sumXY = data.reduce((sum, y, i) => sum + i * y, 0);
    const sumX2 = data.reduce((sum, _, i) => sum + i * i, 0);
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    return { slope, intercept };
}

// 预测未来价格
function predictPrice(data, daysAhead) {
    const { slope, intercept } = linearRegression(data);
    return intercept + slope * (data.length + daysAhead);
}
```

### LSTM 预测 (伪代码)
```python
# 实际使用需要 TensorFlow/PyTorch
model = Sequential([
    LSTM(50, return_sequences=True, input_shape=(time_steps, features)),
    LSTM(50),
    Dense(1)
])

model.compile(optimizer='adam', loss='mse')
model.fit(X_train, y_train, epochs=100, batch_size=32)
```

---

## 📊 资产配置优化

### 现代投资组合理论 (MPT)
```javascript
function optimizePortfolio(expectedReturns, covarianceMatrix, riskTolerance = 0.5) {
    // 简化的最优化算法
    // 实际使用需要二次规划
    
    const n = expectedReturns.length;
    const weights = new Array(n).fill(1/n);
    
    // 调整权重以优化风险收益比
    for (let i = 0; i < n; i++) {
        weights[i] = (1 - riskTolerance) * weights[i] + 
                     riskTolerance * expectedReturns[i] / expectedReturns.reduce((a, b) => a + b, 0);
    }
    
    // 归一化
    const sum = weights.reduce((a, b) => a + b, 0);
    return weights.map(w => w / sum);
}
```

### Black-Litterman 模型
结合市场均衡收益与主观观点:
1. 获取市场Capsim权重
2. 计算均衡收益
3. 融入分析师观点
4. 生成优化后配置

---

## 🎮 模拟交易系统

### 回测引擎
```javascript
class BacktestEngine {
    constructor(initialCapital) {
        this.capital = initialCapital;
        this.positions = {};
        this.trades = [];
        this.history = [];
    }
    
    buy(symbol, quantity, price) {
        const cost = quantity * price;
        if (cost > this.capital) throw new Error('Insufficient capital');
        
        this.capital -= cost;
        this.positions[symbol] = (this.positions[symbol] || 0) + quantity;
        this.trades.push({ type: 'BUY', symbol, quantity, price, time: Date.now() });
    }
    
    sell(symbol, quantity, price) {
        if (!this.positions[symbol] || this.positions[symbol] < quantity) {
            throw new Error('Insufficient shares');
        }
        
        const revenue = quantity * price;
        this.capital += revenue;
        this.positions[symbol] -= quantity;
        this.trades.push({ type: 'SELL', symbol, quantity, price, time: Date.now() });
    }
    
    run(strategy, data) {
        for (const [timestamp, prices] of Object.entries(data)) {
            const signals = strategy(prices, this.positions);
            for (const signal of signals) {
                if (signal.action === 'BUY') {
                    this.buy(signal.symbol, signal.quantity, prices[signal.symbol]);
                } else if (signal.action === 'SELL') {
                    this.sell(signal.symbol, signal.quantity, prices[signal.symbol]);
                }
            }
            this.history.push({
                timestamp,
                capital: this.capital,
                positions: { ...this.positions }
            });
        }
    }
    
    getPerformance() {
        const totalReturn = (this.capital - 100000) / 100000;
        const winRate = this.trades.filter(t => t.type === 'SELL').filter(t => {
            const buyTrade = this.trades.find(b => 
                b.type === 'BUY' && b.symbol === t.symbol && b.time < t.time
            );
            return t.price > buyTrade.price;
        }).length / this.trades.filter(t => t.type === 'SELL').length;
        
        return { totalReturn, winRate, totalTrades: this.trades.length };
    }
}
```

---

## 📱 实时监控仪表盘

### React组件结构
```
App
├── Header (搜索、通知)
├── Sidebar (导航)
├── Dashboard
│   ├── PortfolioSummary
│   ├── Watchlist
│   ├── QuickChart
│   └── MarketOverview
├── Markets (股票网格)
├── Crypto (加密网格)
├── Portfolio (表格+图表)
└── Settings (配置)
```

### WebSocket 实时更新
```javascript
const ws = new WebSocket('wss://stream.binance.com:9443/ws/btcusdt@kline_1m');

ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    const candle = data.k;
    updateChart({
        time: candle.t / 1000,
        open: parseFloat(candle.o),
        high: parseFloat(candle.h),
        low: parseFloat(candle.l),
        close: parseFloat(candle.c)
    });
};
```

---

*文档更新时间: 2026-02-01 07:45 PST*
