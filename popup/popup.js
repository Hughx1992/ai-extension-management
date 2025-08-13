/**
 * Popup 主要逻辑文件
 * 处理用户界面交互、数据显示和与后台通信
 */

class PopupManager {
    constructor() {
        this.currentPage = 'home';
        this.bookmarkStats = {
            total: 0,
            analyzed: 0,
            duplicates: 0
        };
        this.isAnalyzing = false;
        this.analysisProgress = {
            current: 0,
            total: 0
        };
        this.searchEngine = null;
        this.currentSearchResults = [];
        this.searchFiltersVisible = false;
        this.searchSuggestions = [];

        this.init();
    }

    /**
     * 初始化popup界面
     */
    async init() {
        try {
            // 绑定事件监听器
            this.bindEventListeners();

            // 初始化搜索引擎
            await this.initSearchEngine();

            // 加载初始数据
            await this.loadInitialData();

            // 更新UI状态
            this.updateUI();

            console.log('Popup初始化完成');
        } catch (error) {
            console.error('Popup初始化失败:', error);
            this.showNotification('初始化失败，请刷新重试', 'error');
        }
    }

    /**
     * 初始化搜索引擎
     */
    async initSearchEngine() {
        try {
            this.searchEngine = new BookmarkSearchEngine();
            await this.searchEngine.init();
            console.log('🔍 搜索引擎初始化完成');
        } catch (error) {
            console.error('❌ 搜索引擎初始化失败:', error);
        }
    }

    /**
     * 绑定事件监听器
     */
    bindEventListeners() {
        // 底部导航
        const navButtons = document.querySelectorAll('.nav-btn');
        navButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const page = e.currentTarget.dataset.page;
                this.switchPage(page);
            });
        });

        // 快速操作按钮
        document.getElementById('analyze-all-btn')?.addEventListener('click', () => {
            this.startAnalyzeAll();
        });

        document.getElementById('search-btn')?.addEventListener('click', () => {
            this.switchPage('search');
        });

        document.getElementById('find-duplicates-btn')?.addEventListener('click', () => {
            this.findDuplicates();
        });

        // 分析取消按钮
        document.getElementById('cancel-analysis')?.addEventListener('click', () => {
            this.cancelAnalysis();
        });

        // 搜索相关
        const searchInput = document.getElementById('search-input');
        const searchSubmitBtn = document.getElementById('search-submit-btn');
        
        searchInput?.addEventListener('input', (e) => {
            this.handleSearchInput(e.target.value);
        });

        searchInput?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.performSearch(e.target.value);
            }
        });

        searchSubmitBtn?.addEventListener('click', () => {
            const query = searchInput?.value || '';
            this.performSearch(query);
        });

        // 筛选切换
        document.getElementById('filter-toggle')?.addEventListener('click', () => {
            this.toggleFilters();
        });

        // 分类筛选
        const categoryFilters = document.querySelectorAll('#category-filters .chip');
        categoryFilters.forEach(chip => {
            chip.addEventListener('click', (e) => {
                this.handleCategoryFilter(e.currentTarget);
            });
        });

        // 设置项点击
        document.getElementById('ai-config-item')?.addEventListener('click', () => {
            this.openAIConfig();
        });

        // 测试按钮点击
        document.getElementById('test-extension-btn')?.addEventListener('click', () => {
            this.testExtension();
        });

        // 监听来自background的消息
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            this.handleBackgroundMessage(message, sender, sendResponse);
        });
    }

    /**
     * 加载初始数据
     */
    async loadInitialData() {
        try {
            // 显示加载状态
            this.showLoading(true);

            // 获取书签统计
            await this.loadBookmarkStats();

            // 获取AI服务状态
            await this.loadAIStatus();

            // 加载最近分析结果
            await this.loadRecentResults();

            // 隐藏加载状态
            this.showLoading(false);
        } catch (error) {
            console.error('加载初始数据失败:', error);
            this.showLoading(false);
            throw error;
        }
    }

    /**
     * 加载书签统计信息
     */
    async loadBookmarkStats() {
        try {
            // 获取所有书签
            const bookmarks = await this.getAllBookmarks();
            this.bookmarkStats.total = bookmarks.length;

            // 获取分析数据
            const analysisData = await chrome.storage.local.get(['bookmark_analysis']);
            const analyzed = Object.keys(analysisData.bookmark_analysis || {}).length;
            this.bookmarkStats.analyzed = analyzed;

            // 获取重复项数据
            const duplicatesData = await chrome.storage.local.get(['duplicates_found']);
            this.bookmarkStats.duplicates = duplicatesData.duplicates_found?.length || 0;

            console.log('书签统计:', this.bookmarkStats);
        } catch (error) {
            console.error('加载书签统计失败:', error);
        }
    }

    /**
     * 获取所有书签
     */
    async getAllBookmarks() {
        return new Promise((resolve) => {
            chrome.bookmarks.getTree((bookmarkTreeNodes) => {
                const bookmarks = [];
                
                function extractBookmarks(nodes) {
                    for (const node of nodes) {
                        if (node.url) {
                            bookmarks.push(node);
                        }
                        if (node.children) {
                            extractBookmarks(node.children);
                        }
                    }
                }
                
                extractBookmarks(bookmarkTreeNodes);
                resolve(bookmarks);
            });
        });
    }

    /**
     * 加载AI服务状态
     */
    async loadAIStatus() {
        try {
            // 发送消息给background获取AI状态
            const response = await chrome.runtime.sendMessage({
                action: 'get_ai_status'
            });

            if (response?.success) {
                this.updateAIStatus(response.status);
            } else {
                this.updateAIStatus('未配置');
            }
        } catch (error) {
            console.error('加载AI状态失败:', error);
            this.updateAIStatus('错误');
        }
    }

    /**
     * 更新AI状态显示
     */
    updateAIStatus(status) {
        const statusElement = document.getElementById('ai-status');
        const statusDot = statusElement?.querySelector('.status-dot');
        const statusText = statusElement?.querySelector('.status-text');

        if (!statusElement) return;

        switch (status) {
            case '就绪':
                statusDot.style.background = '#10B981';
                statusText.textContent = '就绪';
                break;
            case '分析中':
                statusDot.style.background = '#F59E0B';
                statusText.textContent = '分析中';
                break;
            case '未配置':
                statusDot.style.background = '#6B7280';
                statusText.textContent = '未配置';
                break;
            case '错误':
                statusDot.style.background = '#EF4444';
                statusText.textContent = '错误';
                break;
            default:
                statusDot.style.background = '#6B7280';
                statusText.textContent = status;
        }
    }

    /**
     * 加载最近分析结果
     */
    async loadRecentResults() {
        try {
            const data = await chrome.storage.local.get(['recent_analysis_results']);
            const results = data.recent_analysis_results || [];
            
            this.displayRecentResults(results.slice(0, 5)); // 只显示最近5个
        } catch (error) {
            console.error('加载最近结果失败:', error);
        }
    }

    /**
     * 显示最近分析结果
     */
    displayRecentResults(results) {
        const container = document.getElementById('recent-results-list');
        if (!container) return;

        if (results.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📚</div>
                    <p>暂无分析结果</p>
                    <p class="empty-subtitle">点击上方按钮开始AI分析</p>
                </div>
            `;
            return;
        }

        container.innerHTML = results.map(result => `
            <div class="result-item" data-bookmark-id="${result.bookmarkId}">
                <img src="${result.favicon || '../icons/icon16.png'}" alt="" class="result-favicon">
                <div class="result-content">
                    <div class="result-title">${this.escapeHtml(result.title)}</div>
                    <div class="result-category">${result.category || '未分类'}</div>
                </div>
            </div>
        `).join('');

        // 绑定点击事件
        container.querySelectorAll('.result-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const bookmarkId = e.currentTarget.dataset.bookmarkId;
                this.openBookmark(bookmarkId);
            });
        });
    }

    /**
     * 更新UI显示
     */
    updateUI() {
        // 更新统计数字
        document.getElementById('total-bookmarks').textContent = this.bookmarkStats.total;
        document.getElementById('analyzed-bookmarks').textContent = this.bookmarkStats.analyzed;
        document.getElementById('duplicates-found').textContent = this.bookmarkStats.duplicates;
    }

    /**
     * 切换页面
     */
    switchPage(pageName) {
        // 更新导航状态
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.page === pageName);
        });

        // 切换页面显示
        document.querySelectorAll('.page').forEach(page => {
            page.classList.toggle('active', page.id === `${pageName}-page`);
        });

        this.currentPage = pageName;

        // 页面特定的初始化
        switch (pageName) {
            case 'search':
                this.initSearchPage();
                break;
            case 'categories':
                this.initCategoriesPage();
                break;
            case 'settings':
                this.initSettingsPage();
                break;
        }
    }

    /**
     * 开始分析所有书签
     */
    async startAnalyzeAll() {
        if (this.isAnalyzing) {
            this.showNotification('分析正在进行中，请稍候', 'warning');
            return;
        }

        try {
            this.isAnalyzing = true;
            this.updateAIStatus('分析中');
            
            // 显示进度条
            this.showAnalysisProgress(true);
            
            // 获取所有书签
            const bookmarks = await this.getAllBookmarks();
            this.analysisProgress.total = bookmarks.length;
            this.analysisProgress.current = 0;
            
            // 发送分析请求给background
            const response = await chrome.runtime.sendMessage({
                action: 'analyze_all_bookmarks',
                bookmarks: bookmarks
            });

            if (response?.success) {
                this.showNotification('开始批量分析书签', 'success');
            } else {
                throw new Error(response?.error || '启动分析失败');
            }
        } catch (error) {
            console.error('开始分析失败:', error);
            this.showNotification('启动分析失败: ' + error.message, 'error');
            this.stopAnalysis();
        }
    }

    /**
     * 显示/隐藏分析进度
     */
    showAnalysisProgress(show) {
        const progressElement = document.getElementById('analysis-progress');
        if (progressElement) {
            progressElement.classList.toggle('hidden', !show);
        }
    }

    /**
     * 更新分析进度
     */
    updateAnalysisProgress(current, total, currentItem) {
        this.analysisProgress.current = current;
        this.analysisProgress.total = total;

        const progressCount = document.getElementById('progress-count');
        const progressFill = document.getElementById('progress-fill');
        const currentItemElement = document.getElementById('current-item');

        if (progressCount) {
            progressCount.textContent = `${current}/${total}`;
        }

        if (progressFill) {
            const percentage = total > 0 ? (current / total) * 100 : 0;
            progressFill.style.width = `${percentage}%`;
        }

        if (currentItemElement && currentItem) {
            currentItemElement.textContent = `正在分析: ${currentItem}`;
        }
    }

    /**
     * 停止分析
     */
    stopAnalysis() {
        this.isAnalyzing = false;
        this.updateAIStatus('就绪');
        this.showAnalysisProgress(false);
    }

    /**
     * 取消分析
     */
    async cancelAnalysis() {
        try {
            await chrome.runtime.sendMessage({
                action: 'cancel_analysis'
            });
            
            this.stopAnalysis();
            this.showNotification('已取消分析', 'info');
        } catch (error) {
            console.error('取消分析失败:', error);
        }
    }

    /**
     * 处理来自background的消息
     */
    handleBackgroundMessage(message, sender, sendResponse) {
        switch (message.type) {
            case 'analysis_progress':
                this.updateAnalysisProgress(
                    message.current,
                    message.total,
                    message.currentItem
                );
                break;
                
            case 'analysis_completed':
                this.stopAnalysis();
                this.loadBookmarkStats();
                this.loadRecentResults();
                this.showNotification('分析完成！', 'success');
                break;
                
            case 'analysis_error':
                this.stopAnalysis();
                this.showNotification('分析出错: ' + message.error, 'error');
                break;
        }
    }

    /**
     * 显示通知
     */
    showNotification(message, type = 'info') {
        const notification = document.getElementById('notification');
        if (!notification) return;

        const iconMap = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️'
        };

        notification.querySelector('.notification-icon').textContent = iconMap[type] || 'ℹ️';
        notification.querySelector('.notification-message').textContent = message;
        
        notification.classList.remove('hidden');
        
        // 3秒后自动隐藏
        setTimeout(() => {
            notification.classList.add('hidden');
        }, 3000);
    }

    /**
     * 显示/隐藏加载状态
     */
    showLoading(show) {
        const loadingOverlay = document.getElementById('loading-overlay');
        if (loadingOverlay) {
            loadingOverlay.classList.toggle('hidden', !show);
        }
    }

    /**
     * HTML转义
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * 查找重复书签
     */
    async findDuplicates() {
        this.showNotification('正在查找重复书签...', 'info');
        // TODO: 实现重复检测逻辑
    }

    /**
     * 打开AI配置
     */
    openAIConfig() {
        chrome.tabs.create({ url: 'options/options.html' });
    }

    /**
     * 初始化搜索页面
     */
    initSearchPage() {
        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            searchInput.focus();
        }
    }

    /**
     * 初始化分类页面
     */
    initCategoriesPage() {
        // TODO: 加载分类数据
    }

    /**
     * 初始化设置页面
     */
    initSettingsPage() {
        // TODO: 加载设置数据
    }

    /**
     * 处理搜索输入
     */
    async handleSearchInput(query) {
        if (!this.searchEngine) return;

        // 实时搜索建议
        if (query.length > 0) {
            const suggestions = this.searchEngine.getSearchSuggestions(query, 5);
            this.showSearchSuggestions(suggestions);
        } else {
            this.hideSearchSuggestions();
        }

        // 如果输入长度大于2，执行实时搜索
        if (query.length > 2) {
            await this.performSearch(query, { realtime: true });
        } else if (query.length === 0) {
            this.clearSearchResults();
        }
    }

    /**
     * 执行搜索
     */
    async performSearch(query, options = {}) {
        if (!this.searchEngine || !query.trim()) {
            this.clearSearchResults();
            return;
        }

        try {
            // 显示加载状态
            this.showSearchLoading(true);

            // 执行搜索
            const searchResult = this.searchEngine.search(query.trim(), {
                page: options.page || 1,
                pageSize: options.pageSize || 20,
                ...this.getSearchFilters()
            });

            // 更新搜索结果
            this.currentSearchResults = searchResult.results;
            this.displaySearchResults(searchResult);

            console.log(`🔍 搜索完成: "${query}" 找到 ${searchResult.total} 个结果 (${searchResult.searchTime}ms)`);

        } catch (error) {
            console.error('搜索失败:', error);
            this.showNotification('搜索失败: ' + error.message, 'error');
        } finally {
            this.showSearchLoading(false);
        }
    }

    /**
     * 显示搜索结果
     */
    displaySearchResults(searchResult) {
        const resultsContainer = document.getElementById('search-results-list');
        const resultsCount = document.getElementById('results-count');

        if (!resultsContainer || !resultsCount) return;

        // 更新结果计数
        resultsCount.textContent = `找到 ${searchResult.total} 个结果`;

        // 清空现有结果
        resultsContainer.innerHTML = '';

        if (searchResult.results.length === 0) {
            resultsContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">🔍</div>
                    <p>未找到匹配的书签</p>
                    <p class="empty-subtitle">尝试使用不同的关键词</p>
                </div>
            `;
            return;
        }

        // 显示搜索结果
        searchResult.results.forEach(bookmark => {
            const resultItem = this.createSearchResultItem(bookmark, searchResult.query);
            resultsContainer.appendChild(resultItem);
        });

        // 如果有更多结果，显示加载更多按钮
        if (searchResult.total > searchResult.results.length) {
            const loadMoreBtn = document.createElement('button');
            loadMoreBtn.className = 'load-more-btn';
            loadMoreBtn.textContent = `加载更多 (还有 ${searchResult.total - searchResult.results.length} 个)`;
            loadMoreBtn.onclick = () => this.loadMoreResults(searchResult.query);
            resultsContainer.appendChild(loadMoreBtn);
        }
    }

    /**
     * 创建搜索结果项
     */
    createSearchResultItem(bookmark, query) {
        const item = document.createElement('div');
        item.className = 'result-item';
        item.dataset.bookmarkId = bookmark.id;

        // 高亮匹配的文本
        const highlightedTitle = this.highlightText(bookmark.title, query);
        const highlightedUrl = this.highlightText(bookmark.url, query);

        item.innerHTML = `
            <div class="result-content">
                <div class="result-header">
                    <h4 class="result-title">${highlightedTitle}</h4>
                    <div class="result-score">${bookmark.matchScore}</div>
                </div>
                <div class="result-url">${highlightedUrl}</div>
                <div class="result-meta">
                    <span class="result-domain">${bookmark.domain}</span>
                    <span class="result-date">${this.formatDate(bookmark.dateAdded)}</span>
                    ${bookmark.path ? `<span class="result-path">${bookmark.path}</span>` : ''}
                </div>
                <div class="result-matches">
                    ${bookmark.matchedFields.map(field => `<span class="match-tag">${this.getFieldLabel(field)}</span>`).join('')}
                </div>
            </div>
            <div class="result-actions">
                <button class="action-btn small" onclick="event.stopPropagation(); window.open('${bookmark.url}', '_blank')">
                    <span class="btn-icon">🔗</span>
                </button>
                <button class="action-btn small" onclick="event.stopPropagation(); this.editBookmark('${bookmark.id}')">
                    <span class="btn-icon">✏️</span>
                </button>
            </div>
        `;

        // 点击打开书签
        item.addEventListener('click', () => {
            chrome.tabs.create({ url: bookmark.url });
        });

        return item;
    }

    /**
     * 高亮匹配文本
     */
    highlightText(text, query) {
        if (!query) return this.escapeHtml(text);

        const escapedText = this.escapeHtml(text);
        const escapedQuery = this.escapeHtml(query);
        const regex = new RegExp(`(${escapedQuery})`, 'gi');

        return escapedText.replace(regex, '<mark class="search-highlight">$1</mark>');
    }

    /**
     * 获取字段标签
     */
    getFieldLabel(field) {
        const labels = {
            title: '标题',
            url: 'URL',
            domain: '域名',
            path: '路径'
        };
        return labels[field] || field;
    }

    /**
     * 格式化日期
     */
    formatDate(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return '今天';
        if (diffDays === 1) return '昨天';
        if (diffDays < 7) return `${diffDays}天前`;
        if (diffDays < 30) return `${Math.floor(diffDays / 7)}周前`;
        if (diffDays < 365) return `${Math.floor(diffDays / 30)}个月前`;
        return `${Math.floor(diffDays / 365)}年前`;
    }

    /**
     * 测试扩展功能
     */
    async testExtension() {
        console.log('🧪 开始测试扩展功能...');

        try {
            // 测试书签API
            const bookmarks = await this.getAllBookmarks();
            console.log('✅ 书签API正常，共找到', bookmarks.length, '个书签');

            // 测试存储API
            await chrome.storage.local.set({ test: 'hello' });
            const result = await chrome.storage.local.get(['test']);
            console.log('✅ 存储API正常，测试数据:', result);

            // 测试消息通信
            const response = await chrome.runtime.sendMessage({
                action: 'get_ai_status'
            });
            console.log('✅ 消息通信正常，AI状态:', response);

            this.showNotification('扩展功能测试完成！', 'success');

        } catch (error) {
            console.error('❌ 测试失败:', error);
            this.showNotification('测试失败: ' + error.message, 'error');
        }
    }

    /**
     * 切换搜索筛选器
     */
    toggleFilters() {
        const filtersContainer = document.getElementById('search-filters');
        const toggleBtn = document.getElementById('filter-toggle');
        const arrow = toggleBtn?.querySelector('.arrow');

        if (filtersContainer) {
            this.searchFiltersVisible = !this.searchFiltersVisible;
            filtersContainer.classList.toggle('hidden', !this.searchFiltersVisible);

            if (arrow) {
                arrow.style.transform = this.searchFiltersVisible ? 'rotate(180deg)' : 'rotate(0deg)';
            }
        }
    }

    /**
     * 获取搜索筛选条件
     */
    getSearchFilters() {
        const filters = {};

        // 域名筛选
        const domainFilter = document.getElementById('domain-filter')?.value;
        if (domainFilter) {
            filters.domain = domainFilter;
        }

        // 时间范围筛选
        const timeRange = document.querySelector('input[name="time-range"]:checked')?.value;
        if (timeRange && timeRange !== 'all') {
            const now = Date.now();
            const ranges = {
                'today': now - 24 * 60 * 60 * 1000,
                'week': now - 7 * 24 * 60 * 60 * 1000,
                'month': now - 30 * 24 * 60 * 60 * 1000,
                'year': now - 365 * 24 * 60 * 60 * 1000
            };

            if (ranges[timeRange]) {
                filters.dateRange = {
                    start: ranges[timeRange],
                    end: now
                };
            }
        }

        // 文件夹筛选
        const folderFilter = document.getElementById('folder-filter')?.value;
        if (folderFilter) {
            filters.folder = folderFilter;
        }

        return filters;
    }

    /**
     * 显示搜索建议
     */
    showSearchSuggestions(suggestions) {
        let suggestionsContainer = document.getElementById('search-suggestions');

        if (!suggestionsContainer) {
            suggestionsContainer = document.createElement('div');
            suggestionsContainer.id = 'search-suggestions';
            suggestionsContainer.className = 'search-suggestions';

            const searchBox = document.querySelector('.search-box');
            if (searchBox) {
                searchBox.appendChild(suggestionsContainer);
            }
        }

        if (suggestions.length === 0) {
            suggestionsContainer.classList.add('hidden');
            return;
        }

        suggestionsContainer.innerHTML = suggestions.map(suggestion => `
            <div class="suggestion-item" data-suggestion="${this.escapeHtml(suggestion)}">
                <span class="suggestion-icon">🔍</span>
                <span class="suggestion-text">${this.escapeHtml(suggestion)}</span>
            </div>
        `).join('');

        // 绑定点击事件
        suggestionsContainer.querySelectorAll('.suggestion-item').forEach(item => {
            item.addEventListener('click', () => {
                const suggestion = item.dataset.suggestion;
                const searchInput = document.getElementById('search-input');
                if (searchInput) {
                    searchInput.value = suggestion;
                    this.performSearch(suggestion);
                }
                this.hideSearchSuggestions();
            });
        });

        suggestionsContainer.classList.remove('hidden');
    }

    /**
     * 隐藏搜索建议
     */
    hideSearchSuggestions() {
        const suggestionsContainer = document.getElementById('search-suggestions');
        if (suggestionsContainer) {
            suggestionsContainer.classList.add('hidden');
        }
    }

    /**
     * 显示搜索加载状态
     */
    showSearchLoading(show) {
        const searchBtn = document.getElementById('search-submit-btn');
        const resultsContainer = document.getElementById('search-results-list');

        if (searchBtn) {
            searchBtn.disabled = show;
            searchBtn.textContent = show ? '⏳' : '🔍';
        }

        if (show && resultsContainer) {
            resultsContainer.innerHTML = `
                <div class="loading-state">
                    <div class="loading-spinner"></div>
                    <p>搜索中...</p>
                </div>
            `;
        }
    }

    /**
     * 清空搜索结果
     */
    clearSearchResults() {
        const resultsContainer = document.getElementById('search-results-list');
        const resultsCount = document.getElementById('results-count');

        if (resultsContainer) {
            resultsContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">🔍</div>
                    <p>输入关键词开始搜索</p>
                    <p class="empty-subtitle">支持搜索标题、URL、标签等</p>
                </div>
            `;
        }

        if (resultsCount) {
            resultsCount.textContent = '找到 0 个结果';
        }

        this.currentSearchResults = [];
    }

    /**
     * 加载更多搜索结果
     */
    async loadMoreResults(query) {
        // TODO: 实现分页加载
        console.log('加载更多结果:', query);
    }

    /**
     * 编辑书签
     */
    editBookmark(bookmarkId) {
        // TODO: 实现书签编辑功能
        console.log('编辑书签:', bookmarkId);
    }
}

// 当DOM加载完成时初始化
document.addEventListener('DOMContentLoaded', () => {
    new PopupManager();
});
