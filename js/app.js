// StockTrack - Main Application JavaScript

// API Configuration
const API_CONFIG = {
    stocks: {
        // Using Yahoo Finance API (free, no key required)
        quote: 'https://query1.finance.yahoo.com/v8/finance/chart/',
        search: 'https://query2.finance.yahoo.com/v1finance/search'
    },
    crypto: {
        // Using CoinGecko API (free tier)
        base: 'https://api.coingecko.com/api/v3',
        markets: '/coins/markets',
        search: '/search',
        trending: '/search/trending'
    },
    news: {
        // Using NewsAPI (free tier)
        base: 'https://newsapi.org/v2',
        everything: '/everything'
    }
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    StockTrack.init();
});

// Main Application Object
const StockTrack = {
    // State
    portfolio: JSON.parse(localStorage.getItem('portfolio')) || [],
    watchlist: JSON.parse(localStorage.getItem('watchlist')) || [],
    alerts: JSON.parse(localStorage.getItem('alerts')) || [],
    
    // Current view
    currentView: 'dashboard',
    
    // Chart instance
    chart: null,
    allocationChart: null,
    
    // Market status
    marketStatus: 'closed',
    
    // Initialize
    init() {
        this.setupNavigation();
        this.setupEventListeners();
        this.loadInitialData();
        this.updateMarketStatus();
        this.startAutoRefresh();
    },
    
    // Navigation
    setupNavigation() {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', () => {
                const view = item.dataset.view;
                this.switchView(view);
            });
        });
    },
    
    switchView(viewName) {
        // Update nav
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.view === viewName);
        });
        
        // Update view
        document.querySelectorAll('.view').forEach(view => {
            view.classList.remove('active');
        });
        document.getElementById(viewName).classList.add('active');
        
        this.currentView = viewName;
        
        // Load view-specific data
        this.loadViewData(viewName);
    },
    
    // Event Listeners
    setupEventListeners() {
        // Search
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.handleSearch(e.target.value);
        });
        
        // Refresh
        document.getElementById('refreshBtn').addEventListener('click', () => {
            this.refreshAllData();
        });
        
        // Add Asset Modal
        document.getElementById('addAssetBtn').addEventListener('click', () => {
            this.openModal('addAssetModal');
        });
        
        document.getElementById('cancelAddAsset').addEventListener('click', () => {
            this.closeModal('addAssetModal');
        });
        
        document.getElementById('confirmAddAsset').addEventListener('click', () => {
            this.addAssetToPortfolio();
        });
        
        // Modal close on backdrop click
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('active');
                }
            });
        });
        
        // Filter tabs
        document.querySelectorAll('.filter-tabs .tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const parent = tab.parentElement;
                parent.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                this.handleFilter(tab.dataset.filter, this.currentView);
            });
        });
        
        // Chart range buttons
        document.querySelectorAll('.chart-controls .btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.chart-controls .btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.updateQuickChart(btn.dataset.range);
            });
        });
    },
    
    // Load Initial Data
    async loadInitialData() {
        await Promise.all([
            this.loadWatchlist(),
            this.loadPortfolio(),
            this.loadMarketMovers(),
            this.loadDashboardData()
        ]);
    },
    
    // Load Dashboard
    async loadDashboardData() {
        this.loadQuickChart('AAPL');
        this.updatePortfolioSummary();
    },
    
    // Load Watchlist
    async loadWatchlist() {
        const container = document.getElementById('watchlistItems');
        
        if (this.watchlist.length === 0) {
            // Add default watchlist
            this.watchlist = [
                { symbol: 'AAPL', name: 'Apple Inc.', type: 'stock' },
                { symbol: 'GOOGL', name: 'Alphabet Inc.', type: 'stock' },
                { symbol: 'BTC', name: 'Bitcoin', type: 'crypto' },
                { symbol: 'ETH', name: 'Ethereum', type: 'crypto' }
            ];
        }
        
        container.innerHTML = '';
        
        for (const item of this.watchlist) {
            try {
                const data = await this.fetchQuote(item.symbol, item.type);
                container.innerHTML += this.createWatchlistItem(data);
            } catch (error) {
                console.error(`Error loading ${item.symbol}:`, error);
            }
        }
    },
    
    // Load Market Movers
    async loadMarketMovers() {
        // Simulate movers with demo data
        const movers = [
            { symbol: 'NVDA', name: 'NVIDIA Corp', change: 5.23, price: 188.52 },
            { symbol: 'TSLA', name: 'Tesla Inc', change: -3.45, price: 248.50 },
            { symbol: 'AMD', name: 'AMD Inc', change: 4.12, price: 142.30 },
            { symbol: 'META', name: 'Meta Platforms', change: -2.18, price: 672.97 },
            { symbol: 'AMZN', name: 'Amazon.com', change: 1.87, price: 178.25 },
            { symbol: 'NFLX', name: 'Netflix Inc', change: -4.32, price: 485.60 }
        ];
        
        this.renderMovers(movers);
    },
    
    renderMovers(movers) {
        const container = document.getElementById('moversList');
        container.innerHTML = movers.map(mover => `
            <div class="watchlist-item">
                <div class="item-info">
                    <span class="item-symbol">${mover.symbol}</span>
                    <span class="item-name">${mover.name}</span>
                </div>
                <div class="item-price">
                    <div>$${mover.price.toFixed(2)}</div>
                    <div class="item-change ${mover.change >= 0 ? 'positive' : 'negative'}">
                        ${mover.change >= 0 ? '+' : ''}${mover.change}%
                    </div>
                </div>
            </div>
        `).join('');
    },
    
    // Load Portfolio
    async loadPortfolio() {
        this.updatePortfolioSummary();
        this.renderPortfolioTable();
        this.renderAllocationChart();
    },
    
    updatePortfolioSummary() {
        let totalValue = 0;
        let totalCost = 0;
        
        for (const position of this.portfolio) {
            const currentPrice = await this.fetchPrice(position.symbol);
            const value = position.quantity * currentPrice;
            const cost = position.quantity * position.avgPrice;
            
            totalValue += value;
            totalCost += cost;
        }
        
        const dailyChange = totalValue * 0.0123; // Demo: 1.23% daily change
        const totalReturn = totalCost > 0 ? ((totalValue - totalCost) / totalCost) * 100 : 0;
        
        document.getElementById('totalValue').textContent = this.formatCurrency(totalValue);
        document.getElementById('dailyChange').textContent = 
            `${dailyChange >= 0 ? '+' : ''}${this.formatCurrency(dailyChange)}`;
        document.getElementById('dailyChange').className = 
            `stat-value ${dailyChange >= 0 ? 'positive' : 'negative'}`;
        document.getElementById('totalReturn').textContent = 
            `${totalReturn >= 0 ? '+' : ''}${totalReturn.toFixed(2)}%`;
        document.getElementById('totalReturn').className = 
            `stat-value ${totalReturn >= 0 ? 'positive' : 'negative'}`;
    },
    
    renderPortfolioTable() {
        const tbody = document.getElementById('portfolioTable');
        
        if (this.portfolio.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 40px; color: var(--text-muted);">
                        暂无持仓，点击"添加持仓"开始
                    </td>
                </tr>
            `;
            return;
        }
        
        tbody.innerHTML = this.portfolio.map((position, index) => `
            <tr>
                <td>
                    <strong>${position.symbol}</strong>
                    <br><small style="color: var(--text-secondary)">${position.type === 'stock' ? '股票' : '加密货币'}</small>
                </td>
                <td>${position.quantity}</td>
                <td>${this.formatCurrency(position.avgPrice)}</td>
                <td>${this.formatCurrency(position.currentPrice || position.avgPrice)}</td>
                <td class="${position.currentPrice >= position.avgPrice ? 'positive' : 'negative'}">
                    ${this.calculateProfitLoss(position)}
                </td>
                <td>
                    <button class="btn btn-small btn-danger" onclick="StockTrack.removePosition(${index})">删除</button>
                </td>
            </tr>
        `).join('');
    },
    
    renderAllocationChart() {
        const canvas = document.getElementById('allocationChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        
        // Destroy existing chart
        if (this.allocationChart) {
            this.allocationChart.destroy();
        }
        
        // Prepare data
        const labels = this.portfolio.map(p => p.symbol);
        const data = this.portfolio.map(p => p.quantity * (p.currentPrice || p.avgPrice));
        
        if (data.length === 0) {
            // Show empty state
            ctx.fillStyle = '#64748b';
            ctx.font = '14px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('暂无投资组合数据', canvas.width / 2, canvas.height / 2);
            return;
        }
        
        this.allocationChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: [
                        '#3b82f6', '#10b981', '#f59e0b', '#ef4444',
                        '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#94a3b8',
                            padding: 16
                        }
                    }
                }
            }
        });
    },
    
    // Quick Chart
    async loadQuickChart(symbol) {
        const canvas = document.getElementById('quickChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        
        // Destroy existing chart
        if (this.chart) {
            this.chart.destroy();
        }
        
        // Generate demo data
        const labels = this.generateDateLabels(7);
        const data = this.generatePriceData(7, 150);
        
        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: symbol,
                    data: data,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: '#64748b'
                        }
                    },
                    y: {
                        grid: {
                            color: '#334155'
                        },
                        ticks: {
                            color: '#64748b',
                            callback: (value) => '$' + value.toFixed(0)
                        }
                    }
                },
                interaction: {
                    intersect: false,
                    mode: 'index'
                }
            }
        });
    },
    
    updateQuickChart(range) {
        // Update chart with new range data
        if (this.chart) {
            const points = { '1D': 24, '1W': 7, '1M': 30, '1Y': 365 }[range] || 7;
            const labels = this.generateDateLabels(points);
            const data = this.generatePriceData(points, 150);
            
            this.chart.data.labels = labels;
            this.chart.data.datasets[0].data = data;
            this.chart.update();
        }
    },
    
    // Load Stocks View
    async loadStocksView() {
        const stocks = [
            { symbol: 'AAPL', name: 'Apple Inc.', price: 259.48, change: 0.46, marketCap: '3.81T', volume: '79.6M' },
            { symbol: 'MSFT', name: 'Microsoft Corp', price: 428.72, change: 1.23, marketCap: '3.18T', volume: '22.1M' },
            { symbol: 'GOOGL', name: 'Alphabet Inc.', price: 172.35, change: -0.52, marketCap: '2.14T', volume: '28.5M' },
            { symbol: 'AMZN', name: 'Amazon.com', price: 178.25, change: 1.87, marketCap: '1.86T', volume: '45.2M' },
            { symbol: 'NVDA', name: 'NVIDIA Corp', price: 188.52, change: 5.23, marketCap: '4.59T', volume: '138.7M' },
            { symbol: 'META', name: 'Meta Platforms', price: 672.97, change: -2.18, marketCap: '1.70T', volume: '13.2M' },
            { symbol: 'TSLA', name: 'Tesla Inc', price: 248.50, change: -3.45, marketCap: '789B', volume: '98.5M' },
            { symbol: 'BRK.B', name: 'Berkshire Hathaway', price: 408.23, change: 0.89, marketCap: '785B', volume: '3.8M' }
        ];
        
        this.renderStocksGrid(stocks);
    },
    
    renderStocksGrid(stocks) {
        const grid = document.getElementById('stocksGrid');
        grid.innerHTML = stocks.map(stock => `
            <div class="asset-card" onclick="StockTrack.showAssetDetail('${stock.symbol}', 'stock')">
                <div class="asset-header">
                    <div>
                        <div class="asset-symbol">${stock.symbol}</div>
                        <div class="asset-name">${stock.name}</div>
                    </div>
                    <div class="asset-price">
                        <div class="price">$${stock.price.toFixed(2)}</div>
                        <div class="change ${stock.change >= 0 ? 'positive' : 'negative'}">
                            ${stock.change >= 0 ? '+' : ''}${stock.change}%
                        </div>
                    </div>
                </div>
                <div class="asset-stats">
                    <div class="asset-stat">
                        <span class="asset-stat-label">市值</span>
                        <span class="asset-stat-value">${stock.marketCap}</span>
                    </div>
                    <div class="asset-stat">
                        <span class="asset-stat-label">成交量</span>
                        <span class="asset-stat-value">${stock.volume}</span>
                    </div>
                </div>
            </div>
        `).join('');
    },
    
    // Load Crypto View
    async loadCryptoView() {
        const cryptos = [
            { symbol: 'BTC', name: 'Bitcoin', price: 78931.66, change: -5.93, marketCap: '1.577T', volume: '72.96B' },
            { symbol: 'ETH', name: 'Ethereum', price: 2449.42, change: -9.04, marketCap: '295.63B', volume: '49.82B' },
            { symbol: 'BNB', name: 'BNB', price: 782.22, change: -8.07, marketCap: '106.66B', volume: '3.35B' },
            { symbol: 'SOL', name: 'Solana', price: 105.28, change: -11.04, marketCap: '59.62B', volume: '9.63B' },
            { symbol: 'XRP', name: 'XRP', price: 1.67, change: -4.17, marketCap: '101.36B', volume: '6.64B' },
            { symbol: 'ADA', name: 'Cardano', price: 0.30, change: -6.05, marketCap: '10.70B', volume: '1.43B' },
            { symbol: 'DOGE', name: 'Dogecoin', price: 0.11, change: -8.40, marketCap: '17.73B', volume: '2.77B' },
            { symbol: 'LINK', name: 'Chainlink', price: 10.04, change: -6.53, marketCap: '7.11B', volume: '1.33B' }
        ];
        
        this.renderCryptoGrid(cryptos);
    },
    
    renderCryptoGrid(cryptos) {
        const grid = document.getElementById('cryptoGrid');
        grid.innerHTML = cryptos.map(crypto => `
            <div class="asset-card" onclick="StockTrack.showAssetDetail('${crypto.symbol}', 'crypto')">
                <div class="asset-header">
                    <div>
                        <div class="asset-symbol">${crypto.symbol}</div>
                        <div class="asset-name">${crypto.name}</div>
                    </div>
                    <div class="asset-price">
                        <div class="price">$${crypto.price.toLocaleString()}</div>
                        <div class="change ${crypto.change >= 0 ? 'positive' : 'negative'}">
                            ${crypto.change >= 0 ? '+' : ''}${crypto.change}%
                        </div>
                    </div>
                </div>
                <div class="asset-stats">
                    <div class="asset-stat">
                        <span class="asset-stat-label">市值</span>
                        <span class="asset-stat-value">${crypto.marketCap}</span>
                    </div>
                    <div class="asset-stat">
                        <span class="asset-stat-label">24h交易量</span>
                        <span class="asset-stat-value">${crypto.volume}</span>
                    </div>
                </div>
            </div>
        `).join('');
    },
    
    // Load News
    async loadNews() {
        const news = [
            {
                title: '比特币跌破80,000美元，加密市场继续回调',
                source: '财经时报',
                time: '2小时前',
                image: 'https://picsum.photos/seed/btc/400/200'
            },
            {
                title: '苹果发布Q1财报，超出市场预期',
                source: 'TechCrunch',
                time: '4小时前',
                image: 'https://picsum.photos/seed/aapl/400/200'
            },
            {
                title: 'NVIDIA CEO: AI将继续推动半导体行业增长',
                source: 'Reuters',
                time: '6小时前',
                image: 'https://picsum.photos/seed/nvda/400/200'
            },
            {
                title: '特斯拉股价波动，投资者关注FSD进展',
                source: 'Bloomberg',
                time: '8小时前',
                image: 'https://picsum.photos/seed/tsla/400/200'
            }
        ];
        
        this.renderNews(news);
    },
    
    renderNews(news) {
        const grid = document.getElementById('newsGrid');
        grid.innerHTML = news.map(item => `
            <div class="news-card" onclick="window.open('https://news.google.com/search?q=${encodeURIComponent(item.title)}', '_blank')">
                <img src="${item.image}" alt="${item.title}" class="news-image" onerror="this.src='https://picsum.photos/seed/default/400/200'">
                <div class="news-content">
                    <div class="news-source">${item.source}</div>
                    <h4 class="news-title">${item.title}</h4>
                    <div class="news-time">${item.time}</div>
                </div>
            </div>
        `).join('');
    },
    
    // Load Alerts
    loadAlerts() {
        const container = document.getElementById('alertsList');
        
        if (this.alerts.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 60px; color: var(--text-muted);">
                    <p>暂无价格提醒</p>
                    <button class="btn btn-primary" style="margin-top: 16px;" onclick="document.getElementById('createAlertBtn').click()">
                        创建提醒
                    </button>
                </div>
            `;
            return;
        }
        
        container.innerHTML = this.alerts.map((alert, index) => `
            <div class="alert-item">
                <div class="alert-info">
                    <div class="alert-icon ${alert.condition === 'above' ? 'price-above' : 'price-below'}">
                        ${alert.condition === 'above' ? '📈' : '📉'}
                    </div>
                    <div class="alert-details">
                        <h4>${alert.symbol} ${alert.condition === 'above' ? '高于' : '低于'} ${this.formatCurrency(alert.price)}</h4>
                        <p>当前价: ${this.formatCurrency(alert.currentPrice)}</p>
                    </div>
                </div>
                <button class="btn btn-small btn-danger" onclick="StockTrack.removeAlert(${index})">删除</button>
            </div>
        `).join('');
    },
    
    // Load View Data
    loadViewData(viewName) {
        switch(viewName) {
            case 'dashboard':
                this.loadDashboardData();
                break;
            case 'stocks':
                this.loadStocksView();
                break;
            case 'crypto':
                this.loadCryptoView();
                break;
            case 'portfolio':
                this.loadPortfolio();
                break;
            case 'alerts':
                this.loadAlerts();
                break;
            case 'news':
                this.loadNews();
                break;
        }
    },
    
    // Search
    async handleSearch(query) {
        const results = document.getElementById('searchResults');
        
        if (query.length < 2) {
            results.classList.remove('active');
            return;
        }
        
        // Demo search results
        const demoResults = [
            { symbol: 'AAPL', name: 'Apple Inc.', type: 'stock' },
            { symbol: 'AMZN', name: 'Amazon.com Inc.', type: 'stock' },
            { symbol: 'BTC', name: 'Bitcoin', type: 'crypto' },
            { symbol: 'ETH', name: 'Ethereum', type: 'crypto' }
        ].filter(r => 
            r.symbol.toLowerCase().includes(query.toLowerCase()) ||
            r.name.toLowerCase().includes(query.toLowerCase())
        );
        
        if (demoResults.length === 0) {
            results.classList.remove('active');
            return;
        }
        
        results.innerHTML = demoResults.map(result => `
            <div class="search-result-item" onclick="StockTrack.selectSearchResult('${result.symbol}', '${result.type}')">
                <span>${result.type === 'stock' ? '📊' : '🪙'}</span>
                <div>
                    <strong>${result.symbol}</strong>
                    <br><small style="color: var(--text-secondary)">${result.name}</small>
                </div>
            </div>
        `).join('');
        
        results.classList.add('active');
    },
    
    selectSearchResult(symbol, type) {
        document.getElementById('searchInput').value = symbol;
        document.getElementById('searchResults').classList.remove('active');
        this.showAssetDetail(symbol, type);
    },
    
    // Asset Detail
    showAssetDetail(symbol, type) {
        // For demo, just add to portfolio
        this.addToWatchlist(symbol, type);
        this.showToast(`${symbol} 已添加到自选列表`, 'success');
    },
    
    // Add to Watchlist
    addToWatchlist(symbol, type) {
        const exists = this.watchlist.find(w => w.symbol === symbol);
        if (exists) {
            this.showToast(`${symbol} 已在自选列表中`, 'info');
            return;
        }
        
        this.watchlist.push({ symbol, type, name: symbol });
        localStorage.setItem('watchlist', JSON.stringify(this.watchlist));
        this.loadWatchlist();
    },
    
    // Add to Portfolio
    addAssetToPortfolio() {
        const type = document.getElementById('assetType').value;
        const symbol = document.getElementById('assetSymbol').value.toUpperCase();
        const quantity = parseFloat(document.getElementById('assetQuantity').value);
        const avgPrice = parseFloat(document.getElementById('assetPrice').value);
        
        if (!symbol || !quantity || !avgPrice) {
            this.showToast('请填写所有字段', 'error');
            return;
        }
        
        this.portfolio.push({
            symbol,
            type,
            quantity,
            avgPrice,
            currentPrice: avgPrice
        });
        
        localStorage.setItem('portfolio', JSON.stringify(this.portfolio));
        this.closeModal('addAssetModal');
        this.loadPortfolio();
        this.showToast(`${symbol} 持仓已添加`, 'success');
        
        // Clear form
        document.getElementById('assetSymbol').value = '';
        document.getElementById('assetQuantity').value = '';
        document.getElementById('assetPrice').value = '';
    },
    
    removePosition(index) {
        const position = this.portfolio[index];
        this.portfolio.splice(index, 1);
        localStorage.setItem('portfolio', JSON.stringify(this.portfolio));
        this.loadPortfolio();
        this.showToast(`${position.symbol} 持仓已删除`, 'info');
    },
    
    // Remove Alert
    removeAlert(index) {
        this.alerts.splice(index, 1);
        localStorage.setItem('alerts', JSON.stringify(this.alerts));
        this.loadAlerts();
    },
    
    // Refresh
    refreshAllData() {
        this.showToast('正在刷新数据...', 'info');
        this.loadInitialData();
        setTimeout(() => {
            this.showToast('数据已刷新', 'success');
        }, 1500);
    },
    
    // API Functions - Real Yahoo Finance API
    async fetchQuote(symbol, type) {
        try {
            const response = await fetch(
                `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=1d`
            );
            const data = await response.json();
            
            if (data.chart.result) {
                const result = data.chart.result[0];
                const meta = result.meta;
                const prevClose = meta.chartPreviousClose || meta.previousClose;
                const currentPrice = meta.regularMarketPrice;
                const change = ((currentPrice - prevClose) / prevClose) * 100;
                
                return {
                    symbol: symbol,
                    name: meta.longName || symbol,
                    price: currentPrice,
                    change: change,
                    volume: meta.regularMarketVolume
                };
            }
        } catch (error) {
            console.error(`Error fetching ${symbol}:`, error);
        }
        
        // Fallback to demo data
        const demoQuotes = {
            'AAPL': { symbol: 'AAPL', name: 'Apple Inc.', price: 259.48, change: 0.46 },
            'GOOGL': { symbol: 'GOOGL', name: 'Alphabet Inc.', price: 172.35, change: -0.52 },
            'MSFT': { symbol: 'MSFT', name: 'Microsoft Corp.', price: 428.72, change: 1.23 },
            'AMZN': { symbol: 'AMZN', name: 'Amazon.com Inc.', price: 178.25, change: 1.87 },
            'NVDA': { symbol: 'NVDA', name: 'NVIDIA Corp.', price: 188.52, change: 5.23 },
            'TSLA': { symbol: 'TSLA', name: 'Tesla Inc.', price: 248.50, change: -3.45 },
            'META': { symbol: 'META', name: 'Meta Platforms', price: 672.97, change: -2.18 }
        };
        
        return demoQuotes[symbol] || { symbol, name: symbol, price: 0, change: 0 };
    },
    
    async fetchPrice(symbol) {
        const quote = await this.fetchQuote(symbol, 'stock');
        return quote.price;
    },
    
    // Market Status
    updateMarketStatus() {
        const now = new Date();
        const hour = now.getHours();
        const day = now.getDay();
        
        // Simple market hours check (US markets: 9:30 AM - 4:00 PM ET, Mon-Fri)
        const isWeekday = day >= 1 && day <= 5;
        const isMarketHours = hour >= 9 && hour < 16;
        
        this.marketStatus = (isWeekday && isMarketHours) ? 'open' : 'closed';
        
        const statusDot = document.getElementById('marketStatus');
        const statusText = document.getElementById('marketStatusText');
        
        statusDot.className = `status-dot ${this.marketStatus}`;
        statusText.textContent = this.marketStatus === 'open' ? '市场已开盘' : '市场已关闭';
    },
    
    // Auto Refresh - Real-time updates every 30 seconds
    startAutoRefresh() {
        setInterval(() => {
            if (this.currentView === 'dashboard' || this.currentView === 'stocks') {
                this.refreshAllData();
            }
        }, 30000);
    },
    
    // Filter
    handleFilter(filter, view) {
        // In production, filter real data
        console.log(`Filter: ${filter} in view: ${view}`);
    },
    
    // Utility Functions
    formatCurrency(value) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(value);
    },
    
    calculateProfitLoss(position) {
        const currentPrice = position.currentPrice || position.avgPrice;
        const profit = (currentPrice - position.avgPrice) * position.quantity;
        const percent = ((currentPrice - position.avgPrice) / position.avgPrice) * 100;
        
        return `${profit >= 0 ? '+' : ''}${this.formatCurrency(profit)} (${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%)`;
    },
    
    generateDateLabels(count) {
        const labels = [];
        const now = new Date();
        
        for (let i = count - 1; i >= 0; i--) {
            const date = new Date(now);
            date.setDate(date.getDate() - i);
            labels.push(date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }));
        }
        
        return labels;
    },
    
    generatePriceData(count, basePrice) {
        const data = [];
        let price = basePrice;
        
        for (let i = 0; i < count; i++) {
            price = price * (1 + (Math.random() - 0.5) * 0.02);
            data.push(price);
        }
        
        return data;
    },
    
    // Modal
    openModal(modalId) {
        document.getElementById(modalId).classList.add('active');
    },
    
    closeModal(modalId) {
        document.getElementById(modalId).classList.remove('active');
    },
    
    // Toast
    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = message;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideIn 0.3s ease reverse';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
};

// Export for global access
window.StockTrack = StockTrack;
