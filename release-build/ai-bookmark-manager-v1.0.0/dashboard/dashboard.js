/**
 * AI书签分析仪表板 - 苹果风格数据可视化
 */

// Chart.js加载检查和初始化
function initializeChartJS() {
    // 检查Chart.js是否加载成功
    if (typeof Chart === 'undefined') {
        console.error('❌ Chart.js加载失败');

        // 显示错误提示
        const showChartError = () => {
            document.querySelectorAll('canvas').forEach(canvas => {
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#FF3B30';
                ctx.font = '14px Inter';
                ctx.textAlign = 'center';
                ctx.fillText('Chart.js未加载', canvas.width/2, canvas.height/2 - 10);
                ctx.fillText('请检查文件完整性', canvas.width/2, canvas.height/2 + 10);
            });
        };

        // 延迟显示错误，给DOM时间渲染
        setTimeout(showChartError, 1000);

        // 显示用户友好的错误消息
        const errorDiv = document.createElement('div');
        errorDiv.className = 'sf-error-message';
        errorDiv.innerHTML = `
            <div style="background: #FF3B30; color: white; padding: 12px; border-radius: 8px; margin: 16px; text-align: center;">
                <strong>⚠️ 图表组件加载失败</strong><br>
                <small>请确保chart.min.js文件存在且完整</small>
            </div>
        `;

        const container = document.querySelector('.sf-dashboard-container');
        if (container) {
            container.insertBefore(errorDiv, container.firstChild);
        }
    } else {
        console.log('✅ Chart.js本地文件加载成功');
    }
}

class BookmarkDashboard {
    constructor() {
        this.data = {
            bookmarks: [],
            analysisResults: [],
            categories: {},
            tags: {},
            trends: []
        };

        this.charts = {};
        this.currentSection = 'overview';
        this.currentViewMode = 'list';
        this.currentSearchQuery = '';
        this.currentCategoryFilter = '';
        this.currentRatingFilter = '';

        this.init();
    }

    /**
     * 初始化仪表板
     */
    async init() {
        console.log('🎨 初始化苹果风格仪表板...');
        
        try {
            this.showLoading(true);
            
            // 绑定事件
            this.bindEvents();
            
            // 加载数据
            await this.loadData();
            
            // 渲染界面
            this.renderDashboard();

            // 添加测试数据按钮（如果没有分析数据）
            this.addTestDataButton();

            console.log('✅ 仪表板初始化完成');
        } catch (error) {
            console.error('❌ 仪表板初始化失败:', error);
            this.showError('初始化失败: ' + error.message);
        } finally {
            this.showLoading(false);
        }
    }

    /**
     * 绑定事件监听器
     */
    bindEvents() {
        // 侧边栏导航
        document.querySelectorAll('.sf-nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const section = item.dataset.section;
                this.switchSection(section);
            });
        });

        // 刷新按钮
        document.getElementById('refresh-btn')?.addEventListener('click', () => {
            this.refreshData();
        });

        // 导出按钮
        document.getElementById('export-btn')?.addEventListener('click', () => {
            this.exportData();
        });



        // 搜索功能
        document.getElementById('bookmark-search')?.addEventListener('input', (e) => {
            this.searchBookmarks(e.target.value);
        });

        document.getElementById('tag-search')?.addEventListener('input', (e) => {
            this.searchTags(e.target.value);
        });

        // 视图切换功能
        document.querySelectorAll('.sf-view-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const viewMode = e.currentTarget.dataset.view;
                this.switchViewMode(viewMode);
            });
        });

        // 关闭标签选择
        document.getElementById('close-tag-selection')?.addEventListener('click', () => {
            this.closeTagSelection();
        });

        // 筛选功能
        document.getElementById('category-filter')?.addEventListener('change', (e) => {
            console.log('📂 分类筛选器变更:', e.target.value);
            this.filterBookmarks();
        });

        document.getElementById('rating-filter')?.addEventListener('change', (e) => {
            console.log('⭐ 评分筛选器变更:', e.target.value);
            this.filterBookmarks();
        });

        // 趋势周期选择
        document.getElementById('trend-period')?.addEventListener('change', () => {
            this.renderTrendCharts();
        });
    }

    /**
     * 加载数据
     */
    async loadData() {
        console.log('📊 加载分析数据...');

        try {
            // 从Chrome存储加载数据
            const data = await chrome.storage.local.get(null);
            
            // 处理书签数据
            this.data.bookmarks = await this.loadBookmarks();
            
            // 处理分析结果
            this.data.analysisResults = [];
            for (const [key, value] of Object.entries(data)) {
                if (key.startsWith('analysis_') && value && typeof value === 'object') {
                    const bookmarkId = value.bookmark_id || key.replace('analysis_', '');
                    const bookmark = this.data.bookmarks.find(b => b.id === bookmarkId);
                    if (bookmark) {
                        this.data.analysisResults.push({
                            ...bookmark,
                            analysis: value
                        });
                    }
                }
            }

            // 统计分类和标签
            this.processStatistics();

            console.log('✅ 数据加载完成:', {
                bookmarks: this.data.bookmarks.length,
                analyzed: this.data.analysisResults.length,
                categories: Object.keys(this.data.categories).length,
                tags: Object.keys(this.data.tags).length
            });

            // 详细的分类数据调试
            console.log('📂 详细分类数据:', this.data.categories);
            console.log('🏷️ 详细标签数据:', Object.keys(this.data.tags).slice(0, 10)); // 只显示前10个标签

            // 显示一些分析结果样本
            if (this.data.analysisResults.length > 0) {
                console.log('📊 分析结果样本:', this.data.analysisResults.slice(0, 3));
            } else {
                console.log('⚠️ 没有分析数据，考虑使用测试数据');
                // 可以选择性地添加测试数据
                if (this.data.bookmarks.length > 0) {
                    console.log('💡 提示：点击扩展弹窗中的"🤖 AI分析"来生成数据');
                }
            }

        } catch (error) {
            console.error('❌ 数据加载失败:', error);
            throw error;
        }
    }

    /**
     * 加载书签
     */
    async loadBookmarks() {
        return new Promise((resolve, reject) => {
            chrome.bookmarks.getTree((bookmarkTreeNodes) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                    return;
                }

                const bookmarks = [];
                
                function extractBookmarks(nodes, path = '') {
                    for (const node of nodes) {
                        if (node.url) {
                            bookmarks.push({
                                id: node.id,
                                title: node.title,
                                url: node.url,
                                dateAdded: node.dateAdded,
                                path: path
                            });
                        }
                        if (node.children) {
                            const newPath = path ? `${path}/${node.title}` : node.title;
                            extractBookmarks(node.children, newPath);
                        }
                    }
                }

                extractBookmarks(bookmarkTreeNodes);
                resolve(bookmarks);
            });
        });
    }

    /**
     * 处理统计数据
     */
    processStatistics() {
        this.data.categories = {};
        this.data.tags = {};

        // 统计分类和标签
        this.data.analysisResults.forEach(item => {
            const analysis = item.analysis;
            
            // 分类统计
            if (analysis.category) {
                if (!this.data.categories[analysis.category]) {
                    this.data.categories[analysis.category] = {
                        name: analysis.category,
                        count: 0,
                        bookmarks: [],
                        avgRating: 0
                    };
                }
                this.data.categories[analysis.category].count++;
                this.data.categories[analysis.category].bookmarks.push(item);
            }

            // 标签统计
            if (analysis.tags && Array.isArray(analysis.tags)) {
                analysis.tags.forEach(tag => {
                    if (!this.data.tags[tag]) {
                        this.data.tags[tag] = {
                            name: tag,
                            count: 0,
                            bookmarks: []
                        };
                    }
                    this.data.tags[tag].count++;
                    this.data.tags[tag].bookmarks.push(item);
                });
            }
        });

        // 计算平均评分
        Object.values(this.data.categories).forEach(category => {
            const ratings = category.bookmarks
                .map(b => b.analysis.usefulness || 0)
                .filter(r => r > 0);
            category.avgRating = ratings.length > 0 
                ? ratings.reduce((a, b) => a + b, 0) / ratings.length 
                : 0;
        });
    }

    /**
     * 渲染仪表板
     */
    renderDashboard() {
        this.renderOverviewCards();
        this.renderCharts();
        this.renderCategories();
        this.renderTagCloud();
        this.renderBookmarksList();
        this.renderTrendCharts();
    }

    /**
     * 渲染概览卡片
     */
    renderOverviewCards() {
        const totalBookmarks = this.data.bookmarks.length;
        const analyzedBookmarks = this.data.analysisResults.length;
        const categoriesCount = Object.keys(this.data.categories).length;
        const tagsCount = Object.keys(this.data.tags).length;

        // 更新数字
        document.getElementById('total-bookmarks').textContent = totalBookmarks.toLocaleString();
        document.getElementById('analyzed-bookmarks').textContent = analyzedBookmarks.toLocaleString();
        document.getElementById('categories-count').textContent = categoriesCount.toLocaleString();
        document.getElementById('tags-count').textContent = tagsCount.toLocaleString();

        // 计算趋势（模拟数据）
        const analysisRate = totalBookmarks > 0 ? (analyzedBookmarks / totalBookmarks * 100).toFixed(1) : 0;
        
        document.getElementById('bookmarks-trend').textContent = `${analysisRate}% 已分析`;
        document.getElementById('analyzed-trend').textContent = `+${Math.floor(Math.random() * 20)}%`;
        document.getElementById('categories-trend').textContent = `+${Math.floor(Math.random() * 5)}`;
        document.getElementById('tags-trend').textContent = `+${Math.floor(Math.random() * 15)}`;

        // 添加趋势样式
        document.getElementById('analyzed-trend').className = 'sf-card-trend positive';
    }

    /**
     * 渲染图表
     */
    renderCharts() {
        this.renderCategoryChart();
        this.renderRatingChart();
    }

    /**
     * 渲染分类饼图
     */
    renderCategoryChart() {
        console.log('📊 渲染分类饼图...');

        const ctx = document.getElementById('category-chart');
        if (!ctx) {
            console.error('❌ 找不到分类图表canvas元素');
            return;
        }

        const categories = Object.values(this.data.categories);
        console.log('📂 分类数据:', categories);

        // 检查是否有数据
        if (categories.length === 0) {
            console.log('⚠️ 没有分类数据，显示空状态');
            this.showEmptyChart(ctx, '暂无分类数据\n请先进行AI分析');
            return;
        }

        const labels = categories.map(c => c.name);
        const data = categories.map(c => c.count);
        const colors = [
            '#007AFF', '#34C759', '#FF9500', '#FF3B30',
            '#AF52DE', '#FF2D92', '#5856D6', '#5AC8FA'
        ];

        console.log('📊 图表数据:', { labels, data });

        // 销毁旧图表
        if (this.charts.categoryChart) {
            this.charts.categoryChart.destroy();
        }

        try {
            // 检查Chart.js是否可用
            if (typeof Chart === 'undefined') {
                console.error('❌ Chart.js未加载');
                this.showEmptyChart(ctx, 'Chart.js加载失败');
                return;
            }

            this.charts.categoryChart = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: labels,
                    datasets: [{
                        data: data,
                        backgroundColor: colors.slice(0, labels.length),
                        borderWidth: 0,
                        hoverOffset: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                padding: 20,
                                usePointStyle: true,
                                font: {
                                    family: 'Inter',
                                    size: 12
                                }
                            }
                        }
                    }
                }
            });

            console.log('✅ 分类饼图渲染成功');

        } catch (error) {
            console.error('❌ 分类饼图渲染失败:', error);
            this.showEmptyChart(ctx, '图表渲染失败');
        }
    }

    /**
     * 渲染评分分布图
     */
    renderRatingChart() {
        console.log('📊 渲染评分分布图...');

        const ctx = document.getElementById('rating-chart');
        if (!ctx) {
            console.error('❌ 找不到评分图表canvas元素');
            return;
        }

        // 检查是否有分析数据
        if (this.data.analysisResults.length === 0) {
            console.log('⚠️ 没有分析数据，显示空状态');
            this.showEmptyChart(ctx, '暂无评分数据\n请先进行AI分析');
            return;
        }

        // 统计评分分布
        const ratingDistribution = {};
        for (let i = 1; i <= 10; i++) {
            ratingDistribution[i] = 0;
        }

        this.data.analysisResults.forEach(item => {
            const rating = Math.floor(item.analysis.usefulness || 0);
            if (rating >= 1 && rating <= 10) {
                ratingDistribution[rating]++;
            }
        });

        const labels = Object.keys(ratingDistribution).map(r => `${r}分`);
        const data = Object.values(ratingDistribution);

        console.log('📊 评分分布数据:', { labels, data, total: this.data.analysisResults.length });

        // 销毁旧图表
        if (this.charts.ratingChart) {
            this.charts.ratingChart.destroy();
        }

        try {
            // 检查Chart.js是否可用
            if (typeof Chart === 'undefined') {
                console.error('❌ Chart.js未加载');
                this.showEmptyChart(ctx, 'Chart.js加载失败');
                return;
            }

            this.charts.ratingChart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [{
                        label: '书签数量',
                        data: data,
                        backgroundColor: '#007AFF',
                        borderRadius: 4,
                        borderSkipped: false,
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
                        y: {
                            beginAtZero: true,
                            ticks: {
                                stepSize: 1
                            }
                        }
                    }
                }
            });

            console.log('✅ 评分分布图渲染成功');

        } catch (error) {
            console.error('❌ 评分分布图渲染失败:', error);
            this.showEmptyChart(ctx, '图表渲染失败');
        }
    }

    /**
     * 切换页面
     */
    switchSection(section) {
        // 更新导航状态
        document.querySelectorAll('.sf-nav-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-section="${section}"]`).classList.add('active');

        // 切换页面内容
        document.querySelectorAll('.sf-section').forEach(sec => {
            sec.classList.remove('active');
        });
        document.getElementById(`${section}-section`).classList.add('active');

        this.currentSection = section;

        // 根据页面加载特定内容
        switch (section) {
            case 'categories':
                this.renderCategories();
                break;
            case 'tags':
                this.renderTagCloud();
                break;
            case 'bookmarks':
                this.renderBookmarksList();
                break;
        }
    }

    /**
     * 显示/隐藏加载指示器
     */
    showLoading(show) {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) {
            overlay.classList.toggle('show', show);
        }
    }

    /**
     * 显示错误信息
     */
    showError(message) {
        console.error('❌', message);
        // 这里可以添加错误提示UI
    }

    /**
     * 显示空图表状态
     */
    showEmptyChart(canvas, message) {
        const ctx = canvas.getContext('2d');
        const rect = canvas.getBoundingClientRect();

        // 设置canvas实际尺寸
        canvas.width = rect.width * window.devicePixelRatio;
        canvas.height = rect.height * window.devicePixelRatio;
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

        const { width, height } = rect;

        // 清空画布
        ctx.clearRect(0, 0, width, height);

        // 绘制背景
        ctx.fillStyle = '#F2F2F7';
        ctx.fillRect(0, 0, width, height);

        // 绘制边框
        ctx.strokeStyle = '#E5E5EA';
        ctx.lineWidth = 1;
        ctx.strokeRect(0, 0, width, height);

        // 设置文字样式
        ctx.fillStyle = '#8E8E93';
        ctx.font = '14px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 绘制消息
        const lines = message.split('\n');
        const lineHeight = 20;
        const startY = height / 2 - (lines.length - 1) * lineHeight / 2;

        lines.forEach((line, index) => {
            ctx.fillText(line, width / 2, startY + index * lineHeight);
        });

        console.log('📊 显示空图表状态:', message);
    }

    /**
     * 刷新数据
     */
    async refreshData() {
        console.log('🔄 刷新数据...');
        await this.loadData();
        this.renderDashboard();
    }

    /**
     * 导出数据
     */
    exportData() {
        console.log('📤 导出数据...');

        // 显示导出选项对话框
        this.showExportDialog();
    }

    /**
     * 显示导出选项对话框
     */
    showExportDialog() {
        const dialog = document.createElement('div');
        dialog.className = 'sf-export-dialog';
        dialog.innerHTML = `
            <div class="sf-dialog-overlay">
                <div class="sf-dialog-content">
                    <div class="sf-dialog-header">
                        <h3>📤 导出数据</h3>
                        <button class="sf-dialog-close" onclick="this.closest('.sf-export-dialog').remove()">×</button>
                    </div>
                    <div class="sf-dialog-body">
                        <div class="sf-export-options">
                            <label class="sf-export-option">
                                <input type="radio" name="export-format" value="json" checked>
                                <span>JSON格式 - 完整数据，便于程序处理</span>
                            </label>
                            <label class="sf-export-option">
                                <input type="radio" name="export-format" value="csv">
                                <span>CSV格式 - 表格数据，便于Excel打开</span>
                            </label>
                            <label class="sf-export-option">
                                <input type="radio" name="export-format" value="html">
                                <span>HTML格式 - 网页报告，便于查看</span>
                            </label>
                        </div>
                        <div class="sf-export-content">
                            <label class="sf-checkbox-option">
                                <input type="checkbox" name="include-bookmarks" checked>
                                <span>包含书签详情</span>
                            </label>
                            <label class="sf-checkbox-option">
                                <input type="checkbox" name="include-analysis" checked>
                                <span>包含AI分析结果</span>
                            </label>
                            <label class="sf-checkbox-option">
                                <input type="checkbox" name="include-stats" checked>
                                <span>包含统计数据</span>
                            </label>
                        </div>
                    </div>
                    <div class="sf-dialog-footer">
                        <button class="sf-btn sf-btn-secondary" id="export-cancel-btn">取消</button>
                        <button class="sf-btn sf-btn-primary" id="export-confirm-btn">导出</button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(dialog);

        // 添加事件监听器
        const cancelBtn = dialog.querySelector('#export-cancel-btn');
        const confirmBtn = dialog.querySelector('#export-confirm-btn');

        cancelBtn.addEventListener('click', () => {
            dialog.remove();
        });

        confirmBtn.addEventListener('click', () => {
            console.log('🔄 开始导出...');

            // 先测试简单的文本下载
            try {
                const testBlob = new Blob(['测试导出功能'], { type: 'text/plain' });
                const testUrl = URL.createObjectURL(testBlob);
                const testA = document.createElement('a');
                testA.href = testUrl;
                testA.download = 'test.txt';
                testA.style.display = 'none';
                document.body.appendChild(testA);
                testA.click();
                document.body.removeChild(testA);
                URL.revokeObjectURL(testUrl);
                console.log('✅ 测试下载成功');
            } catch (testError) {
                console.error('❌ 测试下载失败:', testError);
            }

            try {
                this.performExport(dialog);
            } catch (error) {
                console.error('❌ 导出失败:', error);
                alert('导出失败: ' + error.message);
            }
        });
    }

    /**
     * 执行导出
     */
    performExport(dialog) {
        console.log('📤 执行导出操作...');

        try {
            const format = dialog.querySelector('input[name="export-format"]:checked').value;
            const includeBookmarks = dialog.querySelector('input[name="include-bookmarks"]').checked;
            const includeAnalysis = dialog.querySelector('input[name="include-analysis"]').checked;
            const includeStats = dialog.querySelector('input[name="include-stats"]').checked;

            console.log('📋 导出配置:', {
                format,
                includeBookmarks,
                includeAnalysis,
                includeStats
            });

            const exportData = this.prepareExportData(includeBookmarks, includeAnalysis, includeStats);
            console.log('📊 准备的导出数据:', exportData);

            switch (format) {
                case 'json':
                    console.log('📄 导出JSON格式');
                    this.exportAsJSON(exportData);
                    break;
                case 'csv':
                    console.log('📊 导出CSV格式');
                    this.exportAsCSV(exportData);
                    break;
                case 'html':
                    console.log('🌐 导出HTML格式');
                    this.exportAsHTML(exportData);
                    break;
                default:
                    throw new Error('未知的导出格式: ' + format);
            }

            console.log('✅ 导出完成');
            dialog.remove();

        } catch (error) {
            console.error('❌ 导出过程中出错:', error);
            alert('导出失败: ' + error.message);
        }
    }

    /**
     * 准备导出数据
     */
    prepareExportData(includeBookmarks, includeAnalysis, includeStats) {
        const data = {
            exportInfo: {
                timestamp: new Date().toISOString(),
                version: '1.0.0',
                totalBookmarks: this.data.bookmarks.length,
                analyzedBookmarks: this.data.analysisResults.length
            }
        };

        if (includeStats) {
            data.statistics = {
                categories: Object.keys(this.data.categories).map(name => ({
                    name,
                    count: this.data.categories[name].bookmarks.length,
                    avgRating: this.data.categories[name].avgRating || 0
                })),
                tags: Object.keys(this.data.tags).map(name => ({
                    name,
                    count: this.data.tags[name].count || 0
                })).sort((a, b) => b.count - a.count).slice(0, 20)
            };
        }

        if (includeBookmarks || includeAnalysis) {
            data.bookmarks = this.data.analysisResults.map(bookmark => {
                const item = {};

                if (includeBookmarks) {
                    item.id = bookmark.id;
                    item.title = bookmark.title;
                    item.url = bookmark.url;
                    item.dateAdded = bookmark.dateAdded;
                }

                if (includeAnalysis && bookmark.analysis) {
                    item.analysis = bookmark.analysis;
                }

                return item;
            });
        }

        return data;
    }

    /**
     * 导出为JSON格式
     */
    exportAsJSON(data) {
        const blob = new Blob([JSON.stringify(data, null, 2)], {
            type: 'application/json'
        });
        this.downloadFile(blob, `bookmark-analysis-${this.getDateString()}.json`);
    }

    /**
     * 导出为CSV格式
     */
    exportAsCSV(data) {
        if (!data.bookmarks) {
            alert('CSV导出需要包含书签数据');
            return;
        }

        const headers = ['标题', 'URL', '分类', '描述', '标签', '实用性评分', '添加时间'];
        const rows = [headers];

        data.bookmarks.forEach(bookmark => {
            const row = [
                bookmark.title || '',
                bookmark.url || '',
                bookmark.analysis?.category || '',
                bookmark.analysis?.description || '',
                bookmark.analysis?.tags?.join('; ') || '',
                bookmark.analysis?.usefulness || '',
                bookmark.dateAdded ? new Date(bookmark.dateAdded).toLocaleDateString() : ''
            ];
            rows.push(row);
        });

        const csvContent = rows.map(row =>
            row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
        ).join('\n');

        const blob = new Blob(['\ufeff' + csvContent], {
            type: 'text/csv;charset=utf-8'
        });
        this.downloadFile(blob, `bookmark-analysis-${this.getDateString()}.csv`);
    }

    /**
     * 导出为HTML格式
     */
    exportAsHTML(data) {
        const html = this.generateHTMLReport(data);
        const blob = new Blob([html], {
            type: 'text/html;charset=utf-8'
        });
        this.downloadFile(blob, `bookmark-analysis-${this.getDateString()}.html`);
    }

    /**
     * 生成HTML报告
     */
    generateHTMLReport(data) {
        return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>📊 书签分析报告</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; margin: 40px; }
        .header { text-align: center; margin-bottom: 40px; }
        .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 40px; }
        .stat-card { background: #f8f9fa; padding: 20px; border-radius: 8px; text-align: center; }
        .stat-number { font-size: 2em; font-weight: bold; color: #007AFF; }
        .bookmark-item { border: 1px solid #e0e0e0; border-radius: 8px; padding: 15px; margin-bottom: 15px; }
        .bookmark-title { font-weight: bold; color: #333; margin-bottom: 5px; }
        .bookmark-url { color: #666; font-size: 0.9em; margin-bottom: 10px; }
        .bookmark-meta { display: flex; gap: 10px; flex-wrap: wrap; }
        .tag { background: #e3f2fd; color: #1976d2; padding: 2px 8px; border-radius: 12px; font-size: 0.8em; }
        .category { background: #f3e5f5; color: #7b1fa2; padding: 2px 8px; border-radius: 12px; font-size: 0.8em; }
    </style>
</head>
<body>
    <div class="header">
        <h1>📊 AI书签分析报告</h1>
        <p>生成时间: ${new Date(data.exportInfo.timestamp).toLocaleString()}</p>
    </div>

    <div class="stats">
        <div class="stat-card">
            <div class="stat-number">${data.exportInfo.totalBookmarks}</div>
            <div>总书签数</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">${data.exportInfo.analyzedBookmarks}</div>
            <div>已分析</div>
        </div>
        ${data.statistics ? `
        <div class="stat-card">
            <div class="stat-number">${data.statistics.categories.length}</div>
            <div>分类数</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">${data.statistics.tags.length}</div>
            <div>标签数</div>
        </div>
        ` : ''}
    </div>

    ${data.bookmarks ? `
    <h2>📚 书签详情</h2>
    <div class="bookmarks">
        ${data.bookmarks.map(bookmark => `
        <div class="bookmark-item">
            <div class="bookmark-title">${this.escapeHtml(bookmark.title || '')}</div>
            <div class="bookmark-url">${this.escapeHtml(bookmark.url || '')}</div>
            ${bookmark.analysis ? `
            <div class="bookmark-description">${this.escapeHtml(bookmark.analysis.description || '')}</div>
            <div class="bookmark-meta">
                ${bookmark.analysis.category ? `<span class="category">${this.escapeHtml(bookmark.analysis.category)}</span>` : ''}
                ${bookmark.analysis.tags ? bookmark.analysis.tags.map(tag => `<span class="tag">${this.escapeHtml(tag)}</span>`).join('') : ''}
                ${bookmark.analysis.usefulness ? `<span>⭐ ${bookmark.analysis.usefulness.toFixed(1)}</span>` : ''}
            </div>
            ` : ''}
        </div>
        `).join('')}
    </div>
    ` : ''}
</body>
</html>
        `;
    }

    /**
     * 下载文件
     */
    downloadFile(blob, filename) {
        console.log('💾 开始下载文件:', {
            filename,
            blobSize: blob.size,
            blobType: blob.type
        });

        try {
            const url = URL.createObjectURL(blob);
            console.log('🔗 创建下载URL:', url);

            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            a.style.display = 'none';

            // 添加到DOM中以确保点击生效
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);

            // 延迟释放URL
            setTimeout(() => {
                URL.revokeObjectURL(url);
            }, 100);

            console.log('✅ 文件导出成功:', filename);

        } catch (error) {
            console.error('❌ 文件下载失败:', error);
            throw error;
        }
    }

    /**
     * 获取日期字符串
     */
    getDateString() {
        return new Date().toISOString().split('T')[0];
    }



    /**
     * 渲染分类页面
     */
    renderCategories() {
        const container = document.getElementById('categories-grid');
        if (!container) return;

        const categories = Object.values(this.data.categories)
            .sort((a, b) => b.count - a.count);

        if (categories.length === 0) {
            container.innerHTML = '<div class="sf-empty-state">暂无分类数据</div>';
            return;
        }

        const html = categories.map(category => {
            const progress = Math.round((category.count / this.data.analysisResults.length) * 100);
            const topTags = this.getTopTagsForCategory(category.name).slice(0, 3);

            return `
                <div class="sf-category-card" data-category="${category.name}">
                    <div class="sf-category-header">
                        <div class="sf-category-icon">${this.getCategoryIcon(category.name)}</div>
                        <div class="sf-category-info">
                            <h3>${category.name}</h3>
                            <p>${category.count} 个书签</p>
                        </div>
                        <div class="sf-category-progress">
                            <div class="sf-progress-ring" style="background: conic-gradient(var(--sf-primary) ${progress * 3.6}deg, var(--sf-bg-tertiary) 0deg)">
                                ${progress}%
                            </div>
                        </div>
                    </div>
                    <div class="sf-category-tags">
                        ${topTags.map(tag => `<span class="sf-tag">${tag}</span>`).join('')}
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = html;

        // 绑定点击事件
        container.querySelectorAll('.sf-category-card').forEach(card => {
            card.addEventListener('click', () => {
                const category = card.dataset.category;
                this.showCategoryDetails(category);
            });
        });
    }

    /**
     * 渲染经典词云
     */
    renderTagCloud() {
        this.renderClassicWordCloud();
    }

    /**
     * 渲染美观词云
     */
    renderClassicWordCloud() {
        const container = document.getElementById('classic-word-cloud');
        if (!container) return;

        const tags = Object.values(this.data.tags)
            .sort((a, b) => b.count - a.count)
            .slice(0, 30); // 减少到30个标签，避免过于拥挤

        if (tags.length === 0) {
            container.innerHTML = `
                <div class="sf-word-cloud-empty">
                    <div class="sf-word-cloud-empty-icon">🏷️</div>
                    <div class="sf-word-cloud-empty-text">暂无标签数据</div>
                    <div class="sf-word-cloud-empty-hint">请先进行AI分析来生成标签</div>
                </div>
            `;
            return;
        }

        // 计算标签大小等级 (1-6级，减少层级)
        const maxCount = Math.max(...tags.map(t => t.count));
        const minCount = Math.min(...tags.map(t => t.count));

        // 创建标签元素，包含方向信息
        const tagElements = tags.map((tag, index) => {
            const sizeLevel = this.calculateWordCloudSize(tag.count, minCount, maxCount, 6); // 最大6级
            const element = document.createElement('span');

            // 随机选择文字方向
            const directions = ['horizontal', 'vertical', 'diagonal-1', 'diagonal-2'];
            const direction = directions[Math.floor(Math.random() * directions.length)];

            // 大标签更倾向于水平方向
            const finalDirection = sizeLevel >= 5 && Math.random() < 0.7 ? 'horizontal' : direction;

            element.className = `sf-word-cloud-tag size-${sizeLevel} direction-${finalDirection}`;
            element.dataset.tag = tag.name;
            element.dataset.direction = finalDirection;
            element.title = `${tag.name} (${tag.count} 个书签) - 点击查看相关书签`;
            element.textContent = tag.name;

            return { element, tag, sizeLevel, direction: finalDirection };
        });

        // 清空容器
        container.innerHTML = '';

        // 使用改进的词云布局算法
        this.layoutBeautifulWordCloud(container, tagElements);

        // 绑定标签点击事件 - 支持跳转到书签
        container.querySelectorAll('.sf-word-cloud-tag').forEach(tagElement => {
            tagElement.addEventListener('click', (e) => {
                e.stopPropagation();
                const tagName = tagElement.dataset.tag;
                this.handleTagClick(tagName, tagElement);
            });
        });

        console.log('✅ 美观词云渲染完成');
    }

    /**
     * 计算词云标签大小等级
     */
    calculateWordCloudSize(count, minCount, maxCount, maxLevel = 6) {
        if (maxCount === minCount) return Math.ceil(maxLevel / 2); // 如果所有标签数量相同，返回中等大小

        const ratio = (count - minCount) / (maxCount - minCount);

        // 映射到1-maxLevel级，使用更平滑的分布
        const level = Math.ceil(ratio * maxLevel);
        return Math.max(1, Math.min(level, maxLevel));
    }

    /**
     * 美观词云布局算法 - 螺旋式精确布局
     */
    layoutBeautifulWordCloud(container, tagElements) {
        const containerRect = container.getBoundingClientRect();
        const containerWidth = containerRect.width || 800;
        const containerHeight = containerRect.height || 350;

        const centerX = containerWidth / 2;
        const centerY = containerHeight / 2;
        const placedElements = [];

        // 按大小排序，大标签优先
        const sortedElements = [...tagElements].sort((a, b) => b.sizeLevel - a.sizeLevel);

        sortedElements.forEach(({ element, tag, sizeLevel, direction }, index) => {
            container.appendChild(element);

            // 获取元素实际尺寸
            const rect = element.getBoundingClientRect();
            let width = rect.width;
            let height = rect.height;

            // 对于旋转的元素，需要计算包围盒
            if (direction === 'vertical') {
                [width, height] = [height, width]; // 交换宽高
            } else if (direction.includes('diagonal')) {
                // 对角线文字的包围盒更大
                const diagonal = Math.sqrt(width * width + height * height);
                width = height = diagonal * 0.8;
            }

            let position = null;

            if (index === 0) {
                // 第一个（最大）标签放在中心
                position = {
                    x: centerX - rect.width / 2,
                    y: centerY - rect.height / 2
                };
            } else {
                // 使用螺旋算法寻找位置
                position = this.findSpiralPosition(
                    centerX, centerY, width, height, placedElements, containerWidth, containerHeight
                );
            }

            // 设置位置
            element.style.left = `${position.x}px`;
            element.style.top = `${position.y}px`;

            // 记录已放置的元素（使用实际显示尺寸）
            placedElements.push({
                x: position.x,
                y: position.y,
                width: rect.width,
                height: rect.height,
                element: element,
                direction: direction
            });
        });
    }

    /**
     * 螺旋式寻找合适位置
     */
    findSpiralPosition(centerX, centerY, width, height, placedElements, containerWidth, containerHeight) {
        const margin = 15;
        const maxRadius = Math.min(containerWidth, containerHeight) * 0.4;
        const angleStep = Math.PI / 8; // 更细的角度步长
        const radiusStep = 3; // 更小的半径步长

        for (let radius = 20; radius < maxRadius; radius += radiusStep) {
            const stepsInCircle = Math.max(8, Math.floor(2 * Math.PI * radius / 30));
            const currentAngleStep = (2 * Math.PI) / stepsInCircle;

            for (let i = 0; i < stepsInCircle; i++) {
                const angle = i * currentAngleStep;
                const x = centerX + radius * Math.cos(angle) - width / 2;
                const y = centerY + radius * Math.sin(angle) - height / 2;

                // 检查边界
                if (x < margin || y < margin ||
                    x + width > containerWidth - margin ||
                    y + height > containerHeight - margin) {
                    continue;
                }

                // 检查碰撞
                if (!this.checkBeautifulWordCloudCollision(x, y, width, height, placedElements)) {
                    return { x, y };
                }
            }
        }

        // 如果螺旋算法失败，使用随机位置
        return {
            x: Math.random() * (containerWidth - width - 2 * margin) + margin,
            y: Math.random() * (containerHeight - height - 2 * margin) + margin
        };
    }

    /**
     * 打乱数组顺序
     */
    shuffleArray(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }

    /**
     * 美观词云碰撞检测 - 考虑文字方向
     */
    checkBeautifulWordCloudCollision(x, y, width, height, placedElements) {
        const margin = 10; // 适中的间距

        for (const placed of placedElements) {
            // 基础碰撞检测
            if (x < placed.x + placed.width + margin &&
                x + width + margin > placed.x &&
                y < placed.y + placed.height + margin &&
                y + height + margin > placed.y) {
                return true; // 有碰撞
            }
        }
        return false; // 无碰撞
    }

    /**
     * 处理标签点击 - 支持跳转到书签
     */
    handleTagClick(tagName, tagElement) {
        console.log('🏷️ 点击标签:', tagName);

        const tagData = this.data.tags[tagName];
        if (!tagData || !tagData.bookmarks || tagData.bookmarks.length === 0) {
            console.warn('⚠️ 标签没有关联的书签:', tagName);
            return;
        }

        // 如果只有一个书签，直接跳转
        if (tagData.bookmarks.length === 1) {
            const bookmark = tagData.bookmarks[0];
            console.log('🔗 直接跳转到书签:', bookmark.title);
            window.open(bookmark.url, '_blank');
            return;
        }

        // 如果有多个书签，显示选择界面
        this.selectTag(tagName, tagElement);
    }

    /**
     * 选择标签并显示相关书签
     */
    selectTag(tagName, tagElement) {
        console.log('🏷️ 选择标签:', tagName);

        // 更新选中状态
        document.querySelectorAll('.sf-word-cloud-tag').forEach(el => {
            el.classList.remove('selected');
        });
        tagElement.classList.add('selected');

        // 显示标签书签
        this.showTagBookmarks(tagName);
    }

    /**
     * 显示标签对应的书签
     */
    showTagBookmarks(tagName) {
        const section = document.getElementById('selected-tag-section');
        const title = document.getElementById('selected-tag-title');
        const grid = document.getElementById('tag-bookmarks-grid');

        if (!section || !title || !grid) return;

        const tagData = this.data.tags[tagName];
        if (!tagData) return;

        // 更新标题
        title.textContent = `标签: ${tagName} (${tagData.count} 个书签)`;

        // 生成书签网格
        const html = tagData.bookmarks.map(bookmark => {
            const analysis = bookmark.analysis;
            const favicon = this.getFaviconUrl(bookmark.url);

            return `
                <div class="sf-tag-bookmark-card" data-bookmark-url="${this.escapeHtml(bookmark.url)}" style="cursor: pointer;">
                    <div class="sf-tag-bookmark-header">
                        <div class="sf-tag-bookmark-favicon">
                            <img src="${favicon}" alt="" onerror="this.src='data:image/svg+xml,<svg xmlns=\\"http://www.w3.org/2000/svg\\" viewBox=\\"0 0 24 24\\"><rect width=\\"24\\" height=\\"24\\" fill=\\"%23f0f0f0\\"/></svg>'">
                        </div>
                        <div class="sf-tag-bookmark-title">${this.escapeHtml(bookmark.title)}</div>
                    </div>
                    <div class="sf-tag-bookmark-url">${this.escapeHtml(bookmark.url)}</div>
                    <div class="sf-tag-bookmark-description">${this.escapeHtml(analysis.description || '无描述')}</div>
                    <div class="sf-tag-bookmark-meta">
                        <span class="sf-tag-bookmark-category">${analysis.category || '未分类'}</span>
                        <span class="sf-tag-bookmark-rating">⭐ ${(analysis.usefulness || 0).toFixed(1)}</span>
                    </div>
                </div>
            `;
        }).join('');

        grid.innerHTML = html;

        // 添加点击事件监听器
        grid.querySelectorAll('.sf-tag-bookmark-card').forEach(card => {
            card.addEventListener('click', (e) => {
                e.preventDefault();
                const url = card.dataset.bookmarkUrl;
                if (url) {
                    console.log('🔗 打开标签书签:', url);
                    window.open(url, '_blank');
                }
            });
        });

        // 显示区域
        section.style.display = 'block';

        // 添加显示动画
        section.style.opacity = '0';
        section.style.transform = 'translateY(20px)';

        setTimeout(() => {
            section.style.transition = 'all 0.3s ease';
            section.style.opacity = '1';
            section.style.transform = 'translateY(0)';
        }, 10);

        // 滚动到选中区域
        setTimeout(() => {
            section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    }

    /**
     * 关闭标签选择
     */
    closeTagSelection() {
        const section = document.getElementById('selected-tag-section');
        if (section) {
            section.style.display = 'none';
        }

        // 清除选中状态
        document.querySelectorAll('.sf-word-cloud-tag').forEach(el => {
            el.classList.remove('selected');
        });
    }



    /**
     * 渲染书签列表
     */
    renderBookmarksList() {
        const container = document.getElementById('bookmarks-container');
        if (!container) return;

        let bookmarks = [...this.data.analysisResults];

        // 应用搜索筛选
        if (this.currentSearchQuery) {
            bookmarks = bookmarks.filter(bookmark => {
                const title = bookmark.title.toLowerCase();
                const url = bookmark.url.toLowerCase();
                const description = (bookmark.analysis.description || '').toLowerCase();
                const category = (bookmark.analysis.category || '').toLowerCase();

                return title.includes(this.currentSearchQuery) ||
                       url.includes(this.currentSearchQuery) ||
                       description.includes(this.currentSearchQuery) ||
                       category.includes(this.currentSearchQuery);
            });
        }

        // 应用筛选
        const categoryFilterElement = document.getElementById('category-filter');
        const ratingFilterElement = document.getElementById('rating-filter');

        const categoryFilter = categoryFilterElement ? categoryFilterElement.value : this.currentCategoryFilter;
        const ratingFilter = ratingFilterElement ? ratingFilterElement.value : this.currentRatingFilter;

        // 保存当前筛选状态（包括空值）
        this.currentCategoryFilter = categoryFilter;
        this.currentRatingFilter = ratingFilter;

        console.log('🔍 筛选状态:', {
            categoryFilter: categoryFilter,
            ratingFilter: ratingFilter,
            isEmpty: !categoryFilter && !ratingFilter
        });

        if (categoryFilter) {
            bookmarks = bookmarks.filter(b => b.analysis.category === categoryFilter);
            console.log('📂 按分类筛选后:', bookmarks.length, '个书签');
        }

        if (ratingFilter) {
            const [min, max] = ratingFilter.split('-').map(Number);
            bookmarks = bookmarks.filter(b => {
                const rating = b.analysis.usefulness || 0;
                return rating >= min && rating <= max;
            });
            console.log('⭐ 按评分筛选后:', bookmarks.length, '个书签');
        }

        if (bookmarks.length === 0) {
            const emptyMessage = this.currentSearchQuery ?
                `未找到包含 "${this.currentSearchQuery}" 的书签` :
                '暂无符合条件的书签';
            container.innerHTML = `<div class="sf-empty-state">${emptyMessage}</div>`;
            return;
        }

        // 获取当前视图模式
        const viewMode = this.currentViewMode || 'list';

        const html = bookmarks.map(bookmark => {
            const analysis = bookmark.analysis;
            const favicon = this.getFaviconUrl(bookmark.url);
            const timeAgo = this.getTimeAgo(bookmark.dateAdded);

            // 高亮搜索关键词
            const highlightedTitle = this.highlightSearchTerm(bookmark.title, this.currentSearchQuery);
            const highlightedDescription = this.highlightSearchTerm(analysis.description || '无描述', this.currentSearchQuery);

            return `
                <div class="sf-bookmark-item ${viewMode === 'grid' ? 'sf-bookmark-grid-item' : ''}"
                     data-bookmark-id="${bookmark.id}"
                     data-bookmark-url="${this.escapeHtml(bookmark.url)}"
                     style="cursor: pointer;">
                    <div class="sf-bookmark-favicon">
                        <img src="${favicon}" alt="" onerror="this.src='data:image/svg+xml,<svg xmlns=\\"http://www.w3.org/2000/svg\\" viewBox=\\"0 0 24 24\\"><rect width=\\"24\\" height=\\"24\\" fill=\\"%23f0f0f0\\"/></svg>'">
                    </div>
                    <div class="sf-bookmark-content">
                        <h4 class="sf-bookmark-title">${highlightedTitle}</h4>
                        <p class="sf-bookmark-url">${this.escapeHtml(bookmark.url)}</p>
                        <p class="sf-bookmark-description">${highlightedDescription}</p>
                        <div class="sf-bookmark-meta">
                            <span class="sf-category-badge ${this.getCategoryClass(analysis.category)}">${analysis.category || '未分类'}</span>
                            <span class="sf-rating">⭐ ${(analysis.usefulness || 0).toFixed(1)}</span>
                            <span class="sf-date">${timeAgo}</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = html;

        // 添加点击事件监听器
        container.querySelectorAll('.sf-bookmark-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const url = item.dataset.bookmarkUrl;
                if (url) {
                    console.log('🔗 打开书签:', url);
                    window.open(url, '_blank');
                }
            });
        });

        // 更新筛选选项
        this.updateFilterOptions();
    }

    /**
     * 更新筛选选项
     */
    updateFilterOptions() {
        const categoryFilter = document.getElementById('category-filter');
        const ratingFilter = document.getElementById('rating-filter');

        if (categoryFilter) {
            const categories = Object.keys(this.data.categories).sort();
            categoryFilter.innerHTML = '<option value="">所有分类</option>' +
                categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');

            // 恢复之前选中的值（包括空值）
            categoryFilter.value = this.currentCategoryFilter || '';
        }

        if (ratingFilter) {
            // 恢复之前选中的值（包括空值）
            ratingFilter.value = this.currentRatingFilter || '';
        }
    }

    /**
     * 渲染趋势图表
     */
    renderTrendCharts() {
        console.log('📈 开始渲染趋势图表');
        console.log('📊 当前数据状态:', {
            bookmarks: this.data.bookmarks.length,
            categories: Object.keys(this.data.categories).length,
            tags: Object.keys(this.data.tags).length,
            analysisResults: this.data.analysisResults.length
        });

        // 检查Chart.js是否可用
        if (typeof Chart === 'undefined') {
            console.warn('⚠️ Chart.js未加载，跳过图表渲染');
            return;
        }

        // 渲染趋势概览卡片
        this.renderTrendOverview();

        // 渲染书签增长趋势图
        this.renderBookmarkTrendChart();

        // 渲染分类分布饼图
        this.renderCategoryPieChart();

        // 渲染热门标签趋势
        this.renderTrendingTags();

        // 渲染分类增长排行
        this.renderCategoryGrowth();

        console.log('✅ 趋势图表渲染完成');
    }

    /**
     * 渲染趋势概览卡片
     */
    renderTrendOverview() {
        const period = document.getElementById('trend-period')?.value || '7';
        const days = parseInt(period);

        // 计算趋势数据
        const trendData = this.calculateTrendData(days);

        console.log('📊 趋势数据:', trendData);
        console.log('📚 书签总数:', this.data.bookmarks.length);

        // 更新卡片数据
        this.updateElement('bookmark-growth', `+${trendData.bookmarkGrowth}`);
        this.updateElement('analysis-growth', `+${trendData.analysisGrowth}`);
        this.updateElement('tag-growth', `+${trendData.tagGrowth}`);
        this.updateElement('active-categories', trendData.activeCategories);
    }

    /**
     * 计算趋势数据
     */
    calculateTrendData(days) {
        const now = Date.now();
        const periodStart = now - (days * 24 * 60 * 60 * 1000);

        let bookmarkGrowth = 0;
        let analysisGrowth = 0;
        let tagGrowth = 0;
        let activeCategories = new Set();

        // 如果有分析数据，使用分析数据计算
        if (Object.keys(this.data.categories).length > 0) {
            Object.values(this.data.categories).forEach(category => {
                let categoryHasNew = false;

                category.bookmarks.forEach(bookmark => {
                    const bookmarkDate = bookmark.dateAdded || now;

                    if (bookmarkDate >= periodStart) {
                        bookmarkGrowth++;
                        categoryHasNew = true;

                        if (bookmark.analysis) {
                            analysisGrowth++;

                            // 计算新标签
                            if (bookmark.analysis.tags) {
                                bookmark.analysis.tags.forEach(tag => {
                                    tagGrowth += 0.1; // 平均每个书签贡献0.1个新标签
                                });
                            }
                        }
                    }
                });

                if (categoryHasNew) {
                    activeCategories.add(category.name);
                }
            });
        } else {
            // 如果没有分析数据，直接使用原始书签数据
            this.data.bookmarks.forEach(bookmark => {
                const bookmarkDate = bookmark.dateAdded || now;

                if (bookmarkDate >= periodStart) {
                    bookmarkGrowth++;

                    // 根据URL域名简单分类
                    const domain = this.extractDomain(bookmark.url);
                    activeCategories.add(domain);
                }
            });

            // 模拟一些基础数据
            analysisGrowth = Math.floor(bookmarkGrowth * 0.3); // 假设30%有分析
            tagGrowth = Math.floor(bookmarkGrowth * 0.5); // 假设每个书签平均0.5个标签
        }

        return {
            bookmarkGrowth: Math.max(bookmarkGrowth, 0),
            analysisGrowth: Math.max(analysisGrowth, 0),
            tagGrowth: Math.max(Math.floor(tagGrowth), 0),
            activeCategories: Math.max(activeCategories.size, 1)
        };
    }

    /**
     * 从URL提取域名
     */
    extractDomain(url) {
        try {
            const urlObj = new URL(url);
            return urlObj.hostname.replace('www.', '');
        } catch (error) {
            return '其他';
        }
    }

    /**
     * 渲染书签增长趋势图
     */
    renderBookmarkTrendChart() {
        const canvas = document.getElementById('bookmark-trend-chart');
        if (!canvas) {
            console.warn('⚠️ 找不到书签趋势图canvas元素');
            return;
        }

        if (typeof Chart === 'undefined') {
            console.warn('⚠️ Chart.js未加载，无法渲染书签趋势图');
            // 显示加载提示
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#666';
            ctx.font = '14px Inter';
            ctx.textAlign = 'center';
            ctx.fillText('正在加载图表...', canvas.width/2, canvas.height/2);
            return;
        }

        console.log('📊 开始渲染书签增长趋势图');
        const ctx = canvas.getContext('2d');

        // 销毁已存在的图表
        if (canvas.chart) {
            canvas.chart.destroy();
        }

        // 生成最近7天的真实数据
        const labels = [];
        const data = [];
        const now = new Date();

        for (let i = 6; i >= 0; i--) {
            const date = new Date(now);
            date.setDate(date.getDate() - i);
            labels.push(date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }));

            // 计算当天新增的书签数量
            const dayStart = new Date(date);
            dayStart.setHours(0, 0, 0, 0);
            const dayEnd = new Date(date);
            dayEnd.setHours(23, 59, 59, 999);

            let dayCount = 0;
            this.data.bookmarks.forEach(bookmark => {
                const bookmarkDate = new Date(bookmark.dateAdded || Date.now());
                if (bookmarkDate >= dayStart && bookmarkDate <= dayEnd) {
                    dayCount++;
                }
            });

            data.push(dayCount);
        }

        // 如果所有数据都是0，添加一些示例数据
        const totalCount = data.reduce((sum, count) => sum + count, 0);
        if (totalCount === 0) {
            // 使用书签总数生成合理的分布
            const totalBookmarks = this.data.bookmarks.length;
            const avgPerDay = Math.max(1, Math.floor(totalBookmarks / 30)); // 假设30天内添加的

            for (let i = 0; i < data.length; i++) {
                data[i] = Math.floor(Math.random() * (avgPerDay * 2)) + 1;
            }
        }

        canvas.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: '新增书签',
                    data: data,
                    borderColor: '#4A90E2',
                    backgroundColor: 'rgba(74, 144, 226, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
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
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1
                        }
                    }
                }
            }
        });
    }

    /**
     * 渲染分类分布饼图
     */
    renderCategoryPieChart() {
        const canvas = document.getElementById('category-pie-chart');
        if (!canvas) {
            console.warn('⚠️ 找不到分类分布图canvas元素');
            return;
        }

        if (typeof Chart === 'undefined') {
            console.warn('⚠️ Chart.js未加载，无法渲染分类分布图');
            // 显示加载提示
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#666';
            ctx.font = '14px Inter';
            ctx.textAlign = 'center';
            ctx.fillText('正在加载图表...', canvas.width/2, canvas.height/2);
            return;
        }

        console.log('🥧 开始渲染分类分布图');
        const ctx = canvas.getContext('2d');

        // 销毁已存在的图表
        if (canvas.chart) {
            canvas.chart.destroy();
        }

        let categories = [];

        // 如果有分析数据，使用分析数据
        if (Object.keys(this.data.categories).length > 0) {
            categories = Object.entries(this.data.categories)
                .map(([name, data]) => ({
                    name,
                    count: data.bookmarks.length
                }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 6);
        } else {
            // 如果没有分析数据，按域名分类
            const domainCounts = {};
            this.data.bookmarks.forEach(bookmark => {
                const domain = this.extractDomain(bookmark.url);
                domainCounts[domain] = (domainCounts[domain] || 0) + 1;
            });

            categories = Object.entries(domainCounts)
                .map(([name, count]) => ({ name, count }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 6);
        }

        // 如果没有数据，显示占位符
        if (categories.length === 0) {
            categories = [{ name: '暂无数据', count: 1 }];
        }

        const labels = categories.map(cat => cat.name);
        const data = categories.map(cat => cat.count);
        const colors = [
            '#4A90E2', '#50C878', '#FF8C00', '#E65100',
            '#9C27B0', '#607D8B', '#795548', '#FF5722'
        ];

        canvas.chart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: colors.slice(0, data.length),
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    }
                }
            }
        });
    }

    /**
     * 渲染热门标签趋势
     */
    renderTrendingTags() {
        const container = document.getElementById('trending-tags');
        if (!container) return;

        let tags = [];

        // 如果有标签数据，使用标签数据
        if (Object.keys(this.data.tags).length > 0) {
            tags = Object.entries(this.data.tags)
                .map(([name, data]) => ({
                    name,
                    count: data.count,
                    change: Math.floor(Math.random() * 10) - 3 // 模拟变化
                }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 8);
        } else {
            // 如果没有标签数据，基于域名生成简单标签
            const domainCounts = {};
            this.data.bookmarks.forEach(bookmark => {
                const domain = this.extractDomain(bookmark.url);
                domainCounts[domain] = (domainCounts[domain] || 0) + 1;
            });

            tags = Object.entries(domainCounts)
                .map(([name, count]) => ({
                    name,
                    count,
                    change: Math.floor(Math.random() * 5) - 1
                }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 8);
        }

        if (tags.length === 0) {
            container.innerHTML = '<div class="sf-insight-loading">暂无标签数据，请先添加一些书签</div>';
            return;
        }

        const html = tags.map(tag => {
            const changeClass = tag.change > 0 ? 'positive' : tag.change < 0 ? 'negative' : 'neutral';
            const changeText = tag.change > 0 ? `+${tag.change}` : tag.change === 0 ? '0' : tag.change.toString();

            return `
                <div class="sf-trend-item">
                    <div class="sf-trend-item-info">
                        <span class="sf-trend-item-icon">🏷️</span>
                        <span class="sf-trend-item-name">${tag.name}</span>
                    </div>
                    <div>
                        <span class="sf-trend-item-value">${tag.count}</span>
                        <span class="sf-trend-item-change ${changeClass}">${changeText}</span>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = html;
    }

    /**
     * 渲染分类增长排行
     */
    renderCategoryGrowth() {
        const container = document.getElementById('category-growth');
        if (!container) return;

        let categories = [];

        // 如果有分类数据，使用分类数据
        if (Object.keys(this.data.categories).length > 0) {
            categories = Object.entries(this.data.categories)
                .map(([name, data]) => ({
                    name,
                    count: data.bookmarks.length,
                    growth: Math.floor(Math.random() * 15) + 1 // 模拟增长
                }))
                .sort((a, b) => b.growth - a.growth)
                .slice(0, 6);
        } else {
            // 如果没有分类数据，按域名分类
            const domainCounts = {};
            this.data.bookmarks.forEach(bookmark => {
                const domain = this.extractDomain(bookmark.url);
                domainCounts[domain] = (domainCounts[domain] || 0) + 1;
            });

            categories = Object.entries(domainCounts)
                .map(([name, count]) => ({
                    name,
                    count,
                    growth: Math.floor(Math.random() * 10) + 1
                }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 6);
        }

        if (categories.length === 0) {
            container.innerHTML = '<div class="sf-insight-loading">暂无分类数据，请先添加一些书签</div>';
            return;
        }

        const html = categories.map((category, index) => {
            const icons = ['🥇', '🥈', '🥉', '📈', '📊', '📋'];
            const icon = icons[index] || '📂';

            return `
                <div class="sf-trend-item">
                    <div class="sf-trend-item-info">
                        <span class="sf-trend-item-icon">${icon}</span>
                        <span class="sf-trend-item-name">${category.name}</span>
                    </div>
                    <div>
                        <span class="sf-trend-item-value">${category.count}</span>
                        <span class="sf-trend-item-change positive">+${category.growth}</span>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = html;
    }

    /**
     * 工具方法
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    getTimeAgo(timestamp) {
        if (!timestamp) return '未知时间';

        const now = Date.now();
        const diff = now - timestamp;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (minutes < 1) return '刚刚';
        if (minutes < 60) return `${minutes}分钟前`;
        if (hours < 24) return `${hours}小时前`;
        if (days < 30) return `${days}天前`;
        return new Date(timestamp).toLocaleDateString();
    }

    getFaviconUrl(url) {
        try {
            const domain = new URL(url).hostname;
            return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
        } catch {
            return 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="%23f0f0f0"/></svg>';
        }
    }

    getCategoryIcon(category) {
        const icons = {
            '技术开发': '💻',
            '学习教育': '📚',
            '新闻资讯': '📰',
            '娱乐休闲': '🎮',
            '购物消费': '🛒',
            '工具软件': '🔧',
            '社交媒体': '💬',
            '设计创意': '🎨'
        };
        return icons[category] || '📂';
    }

    getCategoryClass(category) {
        const classes = {
            '技术开发': 'tech',
            '学习教育': 'study',
            '新闻资讯': 'news',
            '娱乐休闲': 'entertainment'
        };
        return classes[category] || 'tech';
    }

    calculateTagSize(count, minCount, maxCount) {
        const minSize = 12;
        const maxSize = 24;
        const ratio = (count - minCount) / (maxCount - minCount);
        return Math.floor(minSize + ratio * (maxSize - minSize));
    }

    getTopTagsForCategory(category) {
        const categoryData = this.data.categories[category];
        if (!categoryData) return [];

        const tagCounts = {};
        categoryData.bookmarks.forEach(bookmark => {
            if (bookmark.analysis.tags) {
                bookmark.analysis.tags.forEach(tag => {
                    tagCounts[tag] = (tagCounts[tag] || 0) + 1;
                });
            }
        });

        return Object.entries(tagCounts)
            .sort(([,a], [,b]) => b - a)
            .map(([tag]) => tag);
    }

    /**
     * 搜索和筛选方法
     */
    searchBookmarks(query) {
        console.log('🔍 搜索书签:', query);
        this.currentSearchQuery = query.toLowerCase().trim();
        this.renderBookmarksList();
    }

    searchTags(query) {
        // 实现标签搜索逻辑
        console.log('🔍 搜索标签:', query);
    }

    filterBookmarks() {
        this.renderBookmarksList();
    }



    showCategoryDetails(category) {
        console.log('📂 显示分类详情:', category);
        // 可以打开模态框或跳转到详情页
    }

    showTagDetails(tag) {
        console.log('🏷️ 显示标签详情:', tag);
        // 可以打开模态框或跳转到详情页
    }

    editBookmark(bookmarkId) {
        console.log('✏️ 编辑书签:', bookmarkId);
        // 实现编辑功能
    }

    deleteBookmark(bookmarkId) {
        console.log('🗑️ 删除书签:', bookmarkId);
        // 实现删除功能
    }

    /**
     * 生成测试数据（仅用于演示）
     */
    generateTestData() {
        console.log('🧪 生成测试数据用于演示...');

        if (this.data.bookmarks.length === 0) {
            console.log('⚠️ 没有书签数据，无法生成测试数据');
            return;
        }

        // 生成测试分析结果
        const testCategories = ['技术开发', '学习教育', '新闻资讯', '娱乐休闲', '工具软件'];
        const testTags = ['JavaScript', 'React', 'Vue', 'Python', 'AI', '机器学习', '前端', '后端', '数据库', '算法'];

        this.data.analysisResults = this.data.bookmarks.slice(0, Math.min(50, this.data.bookmarks.length)).map((bookmark, index) => {
            const category = testCategories[index % testCategories.length];
            const tags = testTags.slice(index % 3, (index % 3) + 3);
            const usefulness = Math.floor(Math.random() * 10) + 1;

            return {
                ...bookmark,
                analysis: {
                    category: category,
                    tags: tags,
                    usefulness: usefulness,
                    description: `这是一个关于${category}的优质资源，实用性评分${usefulness}分。`,
                    analyzed_at: Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000 // 最近7天内
                }
            };
        });

        // 重新处理统计数据
        this.processStatistics();

        console.log('✅ 测试数据生成完成:', {
            analyzed: this.data.analysisResults.length,
            categories: Object.keys(this.data.categories).length,
            tags: Object.keys(this.data.tags).length
        });
    }

    /**
     * 添加测试数据按钮（开发调试用）
     */
    addTestDataButton() {
        if (this.data.analysisResults.length === 0 && this.data.bookmarks.length > 0) {
            const button = document.createElement('button');
            button.textContent = '🧪 生成测试数据';
            button.className = 'sf-btn-small';
            button.style.position = 'fixed';
            button.style.bottom = '20px';
            button.style.right = '20px';
            button.style.zIndex = '9999';
            button.style.background = '#007AFF';
            button.style.color = 'white';
            button.style.border = 'none';
            button.style.padding = '10px 15px';
            button.style.borderRadius = '8px';
            button.style.cursor = 'pointer';

            button.addEventListener('click', () => {
                this.generateTestData();
                this.renderDashboard();
                button.remove();
            });

            document.body.appendChild(button);
            console.log('🧪 已添加测试数据按钮');
        }
    }

    /**
     * 测试趋势数据（调试用）
     */
    testTrendData() {
        console.log('🧪 测试趋势数据');
        console.log('书签数据:', this.data.bookmarks.slice(0, 3));
        console.log('分类数据:', this.data.categories);
        console.log('标签数据:', Object.keys(this.data.tags).slice(0, 5));

        const trendData = this.calculateTrendData(7);
        console.log('计算的趋势数据:', trendData);
    }

    /**
     * 更新DOM元素内容的辅助方法
     */
    updateElement(id, content) {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = content;
        } else {
            console.warn(`⚠️ 找不到元素: ${id}`);
        }
    }

    /**
     * 切换视图模式
     */
    switchViewMode(mode) {
        console.log('🔄 切换视图模式:', mode);
        this.currentViewMode = mode;

        // 更新按钮状态
        document.querySelectorAll('.sf-view-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-view="${mode}"]`).classList.add('active');

        // 更新容器类名
        const container = document.getElementById('bookmarks-container');
        if (container) {
            container.className = `sf-bookmarks-container sf-bookmarks-${mode}`;
        }

        // 重新渲染列表
        this.renderBookmarksList();
    }

    /**
     * 高亮搜索关键词
     */
    highlightSearchTerm(text, searchTerm) {
        if (!searchTerm || !text) return this.escapeHtml(text);

        const escapedText = this.escapeHtml(text);
        const escapedTerm = this.escapeHtml(searchTerm);
        const regex = new RegExp(`(${escapedTerm})`, 'gi');

        return escapedText.replace(regex, '<mark class="sf-search-highlight">$1</mark>');
    }
}

// 全局变量，供HTML中的onclick使用
let bookmarkDashboard;

// 初始化仪表板
document.addEventListener('DOMContentLoaded', () => {
    // 首先初始化Chart.js
    initializeChartJS();

    // 然后初始化仪表板
    bookmarkDashboard = new BookmarkDashboard();
});

// 全局测试函数（在控制台中使用）
window.testTrends = () => {
    if (bookmarkDashboard) {
        bookmarkDashboard.testTrendData();
        bookmarkDashboard.renderTrendCharts();
    } else {
        console.log('仪表板未初始化');
    }
};
