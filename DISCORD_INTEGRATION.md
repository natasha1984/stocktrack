# Discord Bot Integration for StockTrack & CryptoTrack

## Overview
Integrate Discord webhooks to send stock/crypto alerts to channels

## Files to Create

### 1. discord-webhook.js
```javascript
class DiscordWebhook {
    constructor(webhookUrl) {
        this.webhookUrl = webhookUrl;
    }
    
    async sendEmbed(options) {
        const payload = {
            embeds: [{
                title: options.title,
                description: options.description,
                color: options.color || 0x5865F2,
                fields: options.fields || [],
                timestamp: new Date().toISOString(),
                footer: {
                    text: 'StockTrack CryptoTrack'
                },
                thumbnail: {
                    url: options.thumbnail
                }
            }]
        };
        
        await fetch(this.webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
    }
    
    async sendPriceAlert(symbol, currentPrice, targetPrice, condition) {
        await this.sendEmbed({
            title: `🔔 价格提醒: ${symbol}`,
            description: condition === 'above' 
                ? `${symbol} 价格已高于目标价`
                : `${symbol} 价格已低于目标价`,
            color: condition === 'above' ? 0x57F287 : 0xED4245,
            fields: [
                { name: '当前价格', value: `$${currentPrice.toLocaleString()}`, inline: true },
                { name: '目标价格', value: `$${targetPrice.toLocaleString()}`, inline: true },
                { name: '条件', value: condition === 'above' ? '高于' : '低于', inline: true }
            ]
        });
    }
    
    async sendDailySummary(portfolio) {
        const totalValue = portfolio.reduce((sum, p) => 
            sum + p.quantity * p.currentPrice, 0);
        
        await this.sendEmbed({
            title: '📊 每日投资组合摘要',
            description: '您的投资组合今日表现',
            fields: [
                { name: '总资产', value: `$${totalValue.toLocaleString()}`, inline: true },
                { name: '持仓数量', value: portfolio.length.toString(), inline: true },
                { name: '更新时间', value: new Date().toLocaleString(), inline: true }
            ]
        });
    }
}
```

### 2. Usage Example
```javascript
// Initialize with webhook URL from Discord server settings
const webhook = new DiscordWebhook('YOUR_DISCORD_WEBHOOK_URL');

// Send price alert
webhook.sendPriceAlert('BTC', 78101, 80000, 'below');

// Send daily summary
webhook.sendDailySummary(portfolio);
```

### 3. Discord Slash Commands (for bot)
```javascript
// price command
async function priceCommand(interaction, cryptoData) {
    const symbol = interaction.options.getString('symbol');
    const data = cryptoData[symbol.toUpperCase()];
    
    await interaction.reply({
        embeds: [{
            title: `${data.icon} ${data.symbol} - ${data.name}`,
            description: `当前价格: $${data.price.toLocaleString()}`,
            color: data.change24h >= 0 ? 0x57F287 : 0xED4245,
            fields: [
                { name: '24h变化', value: `${data.change24h.toFixed(2)}%`, inline: true },
                { name: '市值', value: formatMarketCap(data.marketCap), inline: true }
            ]
        }]
    });
}

// portfolio command
async function portfolioCommand(interaction, portfolio) {
    const totalValue = portfolio.reduce((sum, p) => 
        sum + p.quantity * p.currentPrice, 0);
    
    await interaction.reply({
        embeds: [{
            title: '💼 您的持仓',
            description: `总价值: $${totalValue.toLocaleString()}`,
            fields: portfolio.map(p => ({
                name: p.symbol,
                value: `${p.quantity} × $${p.currentPrice} = $${(p.quantity * p.currentPrice).toLocaleString()}`,
                inline: true
            }))
        }]
    });
}
```

### 4. Slash Commands Setup
```
/price [symbol] - 查看加密货币价格
/portfolio - 查看投资组合
/alert [symbol] [price] [condition] - 创建价格提醒
/trending - 查看热门币种
/market - 查看市场概览
```

### 5. Bot Installation
1. Create Discord Application at https://discord.com/developers/applications
2. Create Bot user
3. Get Bot Token and invite URL
4. Install required packages:
```bash
npm install discord.js dotenv
```
5. Run bot:
```bash
node bot.js
```

## Features
- ✅ Real-time price checks
- ✅ Portfolio tracking
- ✅ Price alerts
- ✅ Market summary
- ✅ Multi-server support
- ✅ Slash commands
- ✅ Interactive buttons
