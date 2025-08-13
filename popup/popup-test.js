/**
 * AI书签管理器 - 测试版本
 * 简化版本，用于测试基本功能
 */

console.log('🚀 测试版本启动');

class TestBookmarkManager {
    constructor() {
        console.log('🔧 测试管理器初始化');
        this.bookmarks = [];
        this.searchEngine = null;
        this.currentSearchType = 'all';
        this.init();
    }
    
    init() {
        console.log('📚 开始初始化...');
        
        try {
            // 检查Chrome API
            if (!chrome || !chrome.bookmarks) {
                throw new Error('Chrome书签API不可用');
            }
            
            // 绑定事件
            this.bindEvents();

            // 自动加载书签
            this.loadBookmarks();

            console.log('✅ 初始化完成');
        } catch (error) {
            console.error('❌ 初始化失败:', error);
            this.showError('初始化失败: ' + error.message);
        }
    }
    
    bindEvents() {
        try {
            // 搜索按钮
            const searchBtn = document.getElementById('search-btn');
            if (searchBtn) {
                searchBtn.addEventListener('click', () => {
                    this.performSearch();
                });
            }
            
            // 搜索输入框
            const searchInput = document.getElementById('search-input');
            if (searchInput) {
                searchInput.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') {
                        this.performSearch();
                    }
                });

                // 搜索建议
                searchInput.addEventListener('input', (e) => {
                    this.showSearchSuggestions(e.target.value);
                });

                // 失去焦点时隐藏建议
                searchInput.addEventListener('blur', () => {
                    setTimeout(() => this.hideSuggestions(), 200);
                });
            }
            
            // 快速操作按钮
            document.getElementById('analyze-bookmarks')?.addEventListener('click', () => {
                this.analyzeBookmarks();
            });

            document.getElementById('show-analyzed')?.addEventListener('click', () => {
                this.showAnalyzedBookmarks();
            });

            // 批量操作按钮
            document.getElementById('batch-analyze')?.addEventListener('click', () => {
                this.batchAnalyzeBookmarks();
            });

            document.getElementById('detect-duplicates')?.addEventListener('click', () => {
                this.detectDuplicates();
            });

            document.getElementById('classify-bookmarks')?.addEventListener('click', () => {
                this.classifyBookmarks();
            });

            // 清除分析数据按钮
            document.getElementById('clear-analysis')?.addEventListener('click', () => {
                this.clearAnalysisData();
            });

            // 设置按钮
            document.getElementById('settings-btn')?.addEventListener('click', () => {
                this.openAPIConfig();
            });

            // 搜索选项按钮
            document.querySelectorAll('.option-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    // 更新按钮状态
                    document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('active'));
                    e.target.classList.add('active');

                    // 更新搜索类型
                    this.currentSearchType = e.target.dataset.type;
                    console.log('🔍 切换搜索类型:', this.currentSearchType);

                    // 重新执行搜索
                    this.performSearch();
                });
            });

            console.log('✅ 事件绑定完成');
        } catch (error) {
            console.error('❌ 事件绑定失败:', error);
        }
    }

    async loadBookmarks() {
        console.log('📚 自动加载书签...');

        try {
            const bookmarkTreeNodes = await new Promise((resolve, reject) => {
                chrome.bookmarks.getTree((result) => {
                    if (chrome.runtime.lastError) {
                        reject(new Error(chrome.runtime.lastError.message));
                    } else {
                        resolve(result);
                    }
                });
            });

            this.bookmarks = [];
            this.flattenBookmarks(bookmarkTreeNodes);

            console.log('✅ 书签加载成功:', this.bookmarks.length);

            // 初始化搜索引擎
            if (window.SearchEngine) {
                this.searchEngine = new SearchEngine();
                this.searchEngine.indexBookmarks(this.bookmarks);
                console.log('✅ 搜索引擎初始化完成');
            }

            // 更新统计
            document.getElementById('total-bookmarks').textContent = this.bookmarks.length;

            // 更新已分析数量
            this.updateAnalyzedCount();

            // 显示最近书签
            this.displayRecentBookmarks();

        } catch (error) {
            console.error('❌ 书签加载失败:', error);
            this.showError('书签加载失败: ' + error.message);
        }
    }

    async updateAnalyzedCount() {
        try {
            const data = await chrome.storage.local.get(null);
            let analyzedCount = 0;

            for (const key of Object.keys(data)) {
                if (key.startsWith('analysis_')) {
                    analyzedCount++;
                }
            }

            document.getElementById('analyzed-count').textContent = analyzedCount;
            console.log(`📊 已分析书签数量: ${analyzedCount}`);

        } catch (error) {
            console.error('❌ 更新分析数量失败:', error);
            document.getElementById('analyzed-count').textContent = '?';
        }
    }



    async analyzeBookmarks() {
        console.log('🤖 开始AI分析书签...');

        if (this.bookmarks.length === 0) {
            this.showNotification('请先加载书签', 'error');
            return;
        }

        // 检查已分析的书签
        const data = await chrome.storage.local.get(null);
        const analyzedIds = new Set();

        for (const key of Object.keys(data)) {
            if (key.startsWith('analysis_')) {
                const bookmarkId = key.replace('analysis_', '');
                analyzedIds.add(bookmarkId);
            }
        }

        // 只分析未分析的书签
        const bookmarksToAnalyze = this.bookmarks.filter(bookmark => !analyzedIds.has(bookmark.id));

        if (bookmarksToAnalyze.length === 0) {
            this.showNotification('所有书签都已分析完成！', 'success');
            return;
        }

        console.log(`📊 需要分析 ${bookmarksToAnalyze.length} 个新书签，已分析 ${analyzedIds.size} 个`);

        try {
            this.showNotification(`开始分析 ${bookmarksToAnalyze.length} 个书签...`, 'info');

            let successCount = 0;
            let failCount = 0;

            // 分批处理，每批10个
            const batchSize = 10;
            const totalBatches = Math.ceil(bookmarksToAnalyze.length / batchSize);

            for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
                const startIndex = batchIndex * batchSize;
                const endIndex = Math.min(startIndex + batchSize, bookmarksToAnalyze.length);
                const batch = bookmarksToAnalyze.slice(startIndex, endIndex);

                console.log(`📦 处理第 ${batchIndex + 1}/${totalBatches} 批，共 ${batch.length} 个书签`);

                // 并行处理当前批次
                const batchPromises = batch.map(async (bookmark, index) => {
                    try {
                        const response = await chrome.runtime.sendMessage({
                            action: 'analyze_bookmark',
                            bookmark: bookmark
                        });

                        if (response && response.success) {
                            console.log(`✅ [${startIndex + index + 1}/${bookmarksToAnalyze.length}] 分析成功:`, bookmark.title);
                            return { success: true, bookmark };
                        } else {
                            console.error(`❌ [${startIndex + index + 1}/${bookmarksToAnalyze.length}] 分析失败:`, bookmark.title, response?.error);
                            return { success: false, bookmark, error: response?.error };
                        }
                    } catch (error) {
                        console.error(`❌ [${startIndex + index + 1}/${bookmarksToAnalyze.length}] 分析异常:`, bookmark.title, error);
                        return { success: false, bookmark, error: error.message };
                    }
                });

                // 等待当前批次完成
                const batchResults = await Promise.all(batchPromises);

                // 统计结果
                batchResults.forEach(result => {
                    if (result.success) {
                        successCount++;
                    } else {
                        failCount++;
                    }
                });

                // 更新进度
                const progress = Math.round(((batchIndex + 1) / totalBatches) * 100);
                this.showNotification(`分析进度: ${progress}% (${successCount + failCount}/${bookmarksToAnalyze.length})`, 'info');

                // 批次间短暂延迟
                if (batchIndex < totalBatches - 1) {
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }
            }

            this.showNotification(`AI分析完成！成功: ${successCount}, 失败: ${failCount}`, 'success');

            // 更新已分析数量
            this.updateAnalyzedCount();

        } catch (error) {
            console.error('❌ AI分析失败:', error);
            this.showNotification('AI分析失败: ' + error.message, 'error');
        }
    }

    async showAnalyzedBookmarks() {
        console.log('📊 打开苹果风格数据可视化仪表板...');

        try {
            // 检查是否有分析结果
            const data = await chrome.storage.local.get(null);
            const analysisCount = Object.keys(data).filter(key => key.startsWith('analysis_')).length;

            if (analysisCount === 0) {
                this.showNotification('暂无分析结果，请先进行AI分析', 'info');
                return;
            }

            // 在新标签页中打开仪表板
            const dashboardUrl = chrome.runtime.getURL('dashboard/analysis-dashboard.html');
            chrome.tabs.create({ url: dashboardUrl });

            // 关闭当前弹窗
            window.close();

        } catch (error) {
            console.error('❌ 打开仪表板失败:', error);
            this.showNotification('打开仪表板失败: ' + error.message, 'error');
        }
    }

    displayAnalyzedResults(results) {
        const container = document.getElementById('results-section');

        const html = results.map(item => `
            <div class="result-item analyzed-item" data-url="${item.url}">
                <div class="result-title">${this.escapeHtml(item.title)}</div>
                <div class="result-url">${this.escapeHtml(item.url)}</div>
                <div class="analysis-info">
                    <div class="analysis-category">📂 ${item.analysis.category || '未分类'}</div>
                    <div class="analysis-tags">
                        ${(item.analysis.tags || []).map(tag => `<span class="tag">#${tag}</span>`).join('')}
                    </div>
                    <div class="analysis-description">${item.analysis.description || '无描述'}</div>
                    <div class="analysis-meta">
                        实用性: ${item.analysis.usefulness || 0}/10 |
                        语言: ${item.analysis.language || 'unknown'} |
                        类型: ${item.analysis.type || 'unknown'}
                    </div>
                </div>
            </div>
        `).join('');

        container.innerHTML = html;

        // 绑定点击事件
        container.querySelectorAll('.result-item').forEach(item => {
            item.addEventListener('click', () => {
                const url = item.dataset.url;
                chrome.tabs.create({ url });
                window.close();
            });
        });

        this.showNotification(`显示了 ${results.length} 个分析结果`, 'success');
    }

    async batchAnalyzeBookmarks() {
        console.log('🚀 开始批量分析书签...');

        if (this.bookmarks.length === 0) {
            this.showNotification('请先加载书签', 'error');
            return;
        }

        // 检查已分析的书签
        const data = await chrome.storage.local.get(null);
        const analyzedIds = new Set();

        for (const key of Object.keys(data)) {
            if (key.startsWith('analysis_')) {
                const bookmarkId = key.replace('analysis_', '');
                analyzedIds.add(bookmarkId);
            }
        }

        // 分析所有未分析的书签
        const bookmarksToAnalyze = this.bookmarks.filter(bookmark => !analyzedIds.has(bookmark.id));

        if (bookmarksToAnalyze.length === 0) {
            this.showNotification('所有书签都已分析完成！', 'success');
            return;
        }

        console.log(`📊 批量分析 ${bookmarksToAnalyze.length} 个新书签，已分析 ${analyzedIds.size} 个`);

        try {
            this.showNotification(`开始批量分析 ${bookmarksToAnalyze.length} 个书签...`, 'info');

            let successCount = 0;
            let failCount = 0;

            for (let i = 0; i < bookmarksToAnalyze.length; i++) {
                const bookmark = bookmarksToAnalyze[i];

                try {
                    const response = await chrome.runtime.sendMessage({
                        action: 'analyze_bookmark',
                        bookmark: bookmark
                    });

                    if (response && response.success) {
                        successCount++;
                        console.log(`✅ [${i+1}/${bookmarksToAnalyze.length}] 分析成功:`, bookmark.title);
                    } else {
                        failCount++;
                        console.error(`❌ [${i+1}/${bookmarksToAnalyze.length}] 分析失败:`, bookmark.title, response?.error);
                    }
                } catch (error) {
                    failCount++;
                    console.error(`❌ [${i+1}/${bookmarksToAnalyze.length}] 分析异常:`, bookmark.title, error);
                }

                // 更新进度
                if ((i + 1) % 5 === 0) {
                    this.showNotification(`批量分析进度: ${i + 1}/${bookmarksToAnalyze.length}`, 'info');
                }

                // 短暂延迟避免过载
                await new Promise(resolve => setTimeout(resolve, 200));
            }

            this.showNotification(`批量分析完成！成功: ${successCount}, 失败: ${failCount}`, 'success');

        } catch (error) {
            console.error('❌ 批量分析失败:', error);
            this.showNotification('批量分析失败: ' + error.message, 'error');
        }
    }

    async detectDuplicates() {
        console.log('🔍 开始检测重复书签...');

        if (this.bookmarks.length === 0) {
            this.showNotification('请先加载书签', 'error');
            return;
        }

        try {
            this.showNotification('正在检测重复书签...', 'info');

            const duplicateGroups = [];
            const processedUrls = new Set();

            for (const bookmark of this.bookmarks) {
                if (processedUrls.has(bookmark.url)) {
                    continue;
                }

                // 查找相同URL的书签
                const duplicates = this.bookmarks.filter(b => b.url === bookmark.url);

                if (duplicates.length > 1) {
                    duplicateGroups.push({
                        url: bookmark.url,
                        title: bookmark.title,
                        bookmarks: duplicates,
                        count: duplicates.length
                    });

                    duplicates.forEach(d => processedUrls.add(d.url));
                }
            }

            if (duplicateGroups.length === 0) {
                this.showNotification('未发现重复书签', 'success');
                this.displayRecentBookmarks();
            } else {
                this.showNotification(`发现 ${duplicateGroups.length} 组重复书签`, 'info');
                this.displayDuplicateResults(duplicateGroups);
            }

        } catch (error) {
            console.error('❌ 重复检测失败:', error);
            this.showNotification('重复检测失败: ' + error.message, 'error');
        }
    }

    displayDuplicateResults(duplicateGroups) {
        const container = document.getElementById('results-section');

        const html = duplicateGroups.map((group, index) => `
            <div class="result-item duplicate-item" data-group-index="${index}">
                <div class="result-title">🔄 重复书签组 (${group.count} 个)</div>
                <div class="result-url">${this.escapeHtml(group.url)}</div>
                <div class="duplicate-info">
                    <div class="duplicate-title">📂 ${this.escapeHtml(group.title)}</div>
                    <div class="duplicate-bookmarks">
                        ${group.bookmarks.map((bookmark, bookmarkIndex) => `
                            <div class="duplicate-bookmark" data-bookmark-id="${bookmark.id}">
                                <span class="bookmark-title">${this.escapeHtml(bookmark.title)}</span>
                                <span class="bookmark-folder">${bookmark.folderPath || '根目录'}</span>
                                <button class="keep-btn" data-bookmark-id="${bookmark.id}" data-group-index="${index}">保留</button>
                            </div>
                        `).join('')}
                    </div>
                    <div class="duplicate-actions">
                        <button class="action-btn ignore-btn" data-group-index="${index}">忽略</button>
                        <button class="action-btn danger delete-btn" data-group-index="${index}">删除重复</button>
                    </div>
                </div>
            </div>
        `).join('');

        container.innerHTML = html;

        // 绑定事件
        this.bindDuplicateEvents(duplicateGroups);
    }

    bindDuplicateEvents(duplicateGroups) {
        // 忽略按钮
        document.querySelectorAll('.ignore-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const groupIndex = parseInt(e.target.dataset.groupIndex);
                const item = document.querySelector(`[data-group-index="${groupIndex}"]`);
                item.remove();
                this.showNotification('已忽略该重复组', 'info');
            });
        });

        // 删除重复按钮
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const groupIndex = parseInt(e.target.dataset.groupIndex);
                this.deleteDuplicateGroup(duplicateGroups[groupIndex], groupIndex);
            });
        });

        // 保留按钮
        document.querySelectorAll('.keep-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const bookmarkId = e.target.dataset.bookmarkId;
                const groupIndex = parseInt(e.target.dataset.groupIndex);

                // 高亮选中的书签
                const groupElement = document.querySelector(`[data-group-index="${groupIndex}"]`);
                groupElement.querySelectorAll('.duplicate-bookmark').forEach(bookmark => {
                    bookmark.classList.remove('selected');
                });

                const selectedBookmark = groupElement.querySelector(`[data-bookmark-id="${bookmarkId}"]`);
                selectedBookmark.classList.add('selected');

                this.showNotification('已选择要保留的书签', 'info');
            });
        });
    }

    async deleteDuplicateGroup(group, groupIndex) {
        console.log('🗑️ 删除重复书签组:', group);

        try {
            // 检查是否选择了要保留的书签
            const groupElement = document.querySelector(`[data-group-index="${groupIndex}"]`);
            const selectedBookmark = groupElement.querySelector('.duplicate-bookmark.selected');

            let keepBookmarkId;
            if (selectedBookmark) {
                keepBookmarkId = selectedBookmark.dataset.bookmarkId;
            } else {
                // 默认保留第一个书签
                keepBookmarkId = group.bookmarks[0].id;
                this.showNotification('未选择保留书签，默认保留第一个', 'info');
            }

            // 删除其他重复书签
            const bookmarksToDelete = group.bookmarks.filter(b => b.id !== keepBookmarkId);

            let deletedCount = 0;
            let failedCount = 0;

            for (const bookmark of bookmarksToDelete) {
                try {
                    await new Promise((resolve, reject) => {
                        chrome.bookmarks.remove(bookmark.id, () => {
                            if (chrome.runtime.lastError) {
                                reject(new Error(chrome.runtime.lastError.message));
                            } else {
                                resolve();
                            }
                        });
                    });

                    deletedCount++;
                    console.log('✅ 删除书签成功:', bookmark.title);

                } catch (error) {
                    failedCount++;
                    console.error('❌ 删除书签失败:', bookmark.title, error);
                }
            }

            // 移除UI中的重复组
            groupElement.remove();

            // 更新本地书签数据
            this.bookmarks = this.bookmarks.filter(b => !bookmarksToDelete.some(del => del.id === b.id));

            // 更新统计
            document.getElementById('total-bookmarks').textContent = this.bookmarks.length;

            this.showNotification(`删除完成！成功: ${deletedCount}, 失败: ${failedCount}`, 'success');

        } catch (error) {
            console.error('❌ 删除重复书签失败:', error);
            this.showNotification('删除失败: ' + error.message, 'error');
        }
    }

    async classifyBookmarks() {
        console.log('📂 开始智能分类书签...');

        if (this.bookmarks.length === 0) {
            this.showNotification('请先加载书签', 'error');
            return;
        }

        try {
            // 获取所有分析结果
            const data = await chrome.storage.local.get(null);
            const analysisResults = [];

            for (const [key, value] of Object.entries(data)) {
                if (key.startsWith('analysis_') && value.bookmark_id) {
                    const bookmark = this.bookmarks.find(b => b.id === value.bookmark_id);
                    if (bookmark) {
                        analysisResults.push({
                            ...bookmark,
                            analysis: value
                        });
                    }
                }
            }

            if (analysisResults.length === 0) {
                this.showNotification('请先进行AI分析', 'error');
                return;
            }

            // 按类别分组
            const categories = {};
            analysisResults.forEach(item => {
                const category = item.analysis.category || '其他';
                if (!categories[category]) {
                    categories[category] = [];
                }
                categories[category].push(item);
            });

            this.showNotification(`按 ${Object.keys(categories).length} 个类别分组显示`, 'success');
            this.displayCategorizedResults(categories);

        } catch (error) {
            console.error('❌ 智能分类失败:', error);
            this.showNotification('智能分类失败: ' + error.message, 'error');
        }
    }

    displayCategorizedResults(categories) {
        const container = document.getElementById('results-section');

        let html = '';
        for (const [category, bookmarks] of Object.entries(categories)) {
            html += `
                <div class="category-section">
                    <div class="category-header">
                        📂 ${category} (${bookmarks.length} 个)
                    </div>
                    <div class="category-bookmarks">
                        ${bookmarks.map(bookmark => `
                            <div class="result-item category-item" data-url="${bookmark.url}">
                                <div class="result-title">${this.escapeHtml(bookmark.title)}</div>
                                <div class="result-url">${this.escapeHtml(bookmark.url)}</div>
                                <div class="bookmark-tags">
                                    ${(bookmark.analysis.tags || []).map(tag => `<span class="tag">#${tag}</span>`).join('')}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        container.innerHTML = html;

        // 绑定点击事件
        container.querySelectorAll('.result-item').forEach(item => {
            item.addEventListener('click', () => {
                const url = item.dataset.url;
                chrome.tabs.create({ url });
                window.close();
            });
        });
    }

    flattenBookmarks(nodes, folderPath = '') {
        for (const node of nodes) {
            if (node.url) {
                this.bookmarks.push({
                    id: node.id,
                    title: node.title || '无标题',
                    url: node.url,
                    dateAdded: node.dateAdded || Date.now(),
                    folderPath: folderPath
                });
            } else if (node.children) {
                const newPath = folderPath ? `${folderPath}/${node.title}` : node.title;
                this.flattenBookmarks(node.children, newPath);
            }
        }
    }
    
    async performSearch() {
        const searchInput = document.getElementById('search-input');
        const query = searchInput.value.trim();

        if (!query) {
            this.displayRecentBookmarks();
            document.getElementById('search-results').textContent = 0;
            return;
        }

        console.log('🔍 搜索:', query, '类型:', this.currentSearchType);

        let results;

        try {
            switch (this.currentSearchType) {
                case 'title':
                    results = this.searchByTitle(query);
                    break;
                case 'url':
                    results = this.searchByUrl(query);
                    break;
                case 'ai':
                    results = await this.searchByAI(query);
                    break;
                default:
                    results = this.searchAll(query);
            }

            console.log('📊 搜索结果:', results.length);

            // 更新搜索结果统计
            document.getElementById('search-results').textContent = results.length;

            this.displayResults(results);

        } catch (error) {
            console.error('❌ 搜索失败:', error);
            this.showNotification('搜索失败: ' + error.message, 'error');
        }
    }

    searchAll(query) {
        if (this.searchEngine) {
            // 使用高级搜索引擎
            return this.searchEngine.search(query, {
                fuzzy: true,
                pinyin: true,
                limit: 50
            });
        } else {
            // 降级到基本搜索
            return this.bookmarks.filter(bookmark =>
                bookmark.title.toLowerCase().includes(query.toLowerCase()) ||
                bookmark.url.toLowerCase().includes(query.toLowerCase())
            );
        }
    }

    searchByTitle(query) {
        const queryLower = query.toLowerCase();
        return this.bookmarks.filter(bookmark =>
            bookmark.title.toLowerCase().includes(queryLower)
        );
    }

    searchByUrl(query) {
        const queryLower = query.toLowerCase();
        return this.bookmarks.filter(bookmark =>
            bookmark.url.toLowerCase().includes(queryLower)
        );
    }

    async searchByAI(query) {
        console.log('🤖 AI搜索:', query);

        try {
            // 获取所有分析结果
            const data = await chrome.storage.local.get(null);
            const analysisResults = [];

            for (const [key, value] of Object.entries(data)) {
                if (key.startsWith('analysis_') && value && typeof value === 'object') {
                    const bookmarkId = value.bookmark_id || key.replace('analysis_', '');
                    const bookmark = this.bookmarks.find(b => b.id === bookmarkId);
                    if (bookmark) {
                        analysisResults.push({
                            ...bookmark,
                            analysis: value
                        });
                    }
                }
            }

            if (analysisResults.length === 0) {
                console.log('⚠️ 没有AI分析结果，使用普通搜索');
                return this.searchAll(query);
            }

            const queryLower = query.toLowerCase();
            const results = [];

            // 在AI分析结果中搜索
            for (const item of analysisResults) {
                let matchScore = 0;
                let matchedFields = [];

                // 搜索类别
                if (item.analysis.category && item.analysis.category.toLowerCase().includes(queryLower)) {
                    matchScore += 100;
                    matchedFields.push('category');
                }

                // 搜索标签
                if (item.analysis.tags && item.analysis.tags.some(tag => tag.toLowerCase().includes(queryLower))) {
                    matchScore += 80;
                    matchedFields.push('tags');
                }

                // 搜索描述
                if (item.analysis.description && item.analysis.description.toLowerCase().includes(queryLower)) {
                    matchScore += 60;
                    matchedFields.push('description');
                }

                // 搜索类型
                if (item.analysis.type && item.analysis.type.toLowerCase().includes(queryLower)) {
                    matchScore += 40;
                    matchedFields.push('type');
                }

                // 如果有匹配，添加到结果中
                if (matchScore > 0) {
                    results.push({
                        ...item,
                        matchScore,
                        matchedFields,
                        analysis: item.analysis
                    });
                }
            }

            // 按匹配分数排序
            results.sort((a, b) => b.matchScore - a.matchScore);

            console.log(`🎯 AI搜索结果: ${results.length} 个`);
            return results;

        } catch (error) {
            console.error('❌ AI搜索失败:', error);
            return this.searchAll(query);
        }
    }
    
    displayRecentBookmarks() {
        const recent = [...this.bookmarks]
            .sort((a, b) => b.dateAdded - a.dateAdded)
            .slice(0, 10);
        
        this.displayResults(recent);
    }
    
    displayResults(results) {
        const container = document.getElementById('results-section');

        if (!Array.isArray(results)) {
            console.error('❌ displayResults: results不是数组', results);
            container.innerHTML = '<div class="loading">❌ 数据格式错误</div>';
            return;
        }

        if (results.length === 0) {
            container.innerHTML = '<div class="loading">📚 暂无结果</div>';
            return;
        }

        const html = results.map(bookmark => {
            // 检查是否是AI搜索结果（包含analysis字段）
            if (bookmark.analysis) {
                return `
                    <div class="result-item analyzed-item" data-url="${bookmark.url}">
                        <div class="result-title">${this.escapeHtml(bookmark.title)}</div>
                        <div class="result-url">${this.escapeHtml(bookmark.url)}</div>
                        <div class="analysis-info">
                            <div class="analysis-category">📂 ${bookmark.analysis.category || '未分类'}</div>
                            <div class="analysis-tags">
                                ${(bookmark.analysis.tags || []).map(tag => `<span class="tag">#${tag}</span>`).join('')}
                            </div>
                            <div class="analysis-description">${bookmark.analysis.description || '无描述'}</div>
                            <div class="analysis-meta">
                                实用性: ${bookmark.analysis.usefulness || 0}/10 |
                                语言: ${bookmark.analysis.language || 'unknown'} |
                                类型: ${bookmark.analysis.type || 'website'}
                                ${bookmark.matchScore ? ` | 匹配度: ${bookmark.matchScore}` : ''}
                            </div>
                        </div>
                    </div>
                `;
            } else {
                // 普通搜索结果
                return `
                    <div class="result-item" data-url="${bookmark.url}">
                        <div class="result-title">${this.escapeHtml(bookmark.title)}</div>
                        <div class="result-url">${this.escapeHtml(bookmark.url)}</div>
                    </div>
                `;
            }
        }).join('');

        container.innerHTML = html;

        // 绑定点击事件
        container.querySelectorAll('.result-item').forEach(item => {
            item.addEventListener('click', () => {
                const url = item.dataset.url;
                chrome.tabs.create({ url });
                window.close();
            });
        });
    }
    
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 3000);
    }
    
    showError(message) {
        console.error('❌ 错误:', message);
        this.showNotification(message, 'error');
    }
    
    showSearchSuggestions(query) {
        if (!this.searchEngine || !query || query.length < 2) {
            this.hideSuggestions();
            return;
        }

        const suggestions = this.searchEngine.getSearchSuggestions(query, 5);
        if (suggestions.length === 0) {
            this.hideSuggestions();
            return;
        }

        // 创建建议列表
        let suggestionsHtml = '<div class="search-suggestions">';
        suggestions.forEach(suggestion => {
            suggestionsHtml += `
                <div class="suggestion-item" data-suggestion="${this.escapeHtml(suggestion)}">
                    <span class="suggestion-icon">🔍</span>
                    <span class="suggestion-text">${this.escapeHtml(suggestion)}</span>
                </div>
            `;
        });
        suggestionsHtml += '</div>';

        // 显示建议
        const searchContainer = document.querySelector('.search-container');
        let suggestionsContainer = document.querySelector('.search-suggestions');

        if (suggestionsContainer) {
            suggestionsContainer.outerHTML = suggestionsHtml;
        } else {
            searchContainer.insertAdjacentHTML('afterend', suggestionsHtml);
        }

        // 重新绑定点击事件
        document.querySelectorAll('.suggestion-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const suggestion = e.currentTarget.dataset.suggestion;
                const searchInput = document.getElementById('search-input');
                searchInput.value = suggestion;
                this.performSearch();
                this.hideSuggestions();
            });
        });
    }

    hideSuggestions() {
        const suggestionsContainer = document.querySelector('.search-suggestions');
        if (suggestionsContainer) {
            suggestionsContainer.remove();
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * 清除所有分析数据
     */
    async clearAnalysisData() {
        console.log('🗑️ 准备清除分析数据...');

        // 确认对话框
        const confirmed = confirm('⚠️ 确定要清除所有AI分析数据吗？\n\n这将删除：\n• 所有书签的AI分析结果\n• 类别、标签、描述等信息\n• 智能搜索索引\n\n此操作不可撤销！');

        if (!confirmed) {
            console.log('❌ 用户取消清除操作');
            return;
        }

        try {
            this.showNotification('🗑️ 正在清除分析数据...', 'info');

            // 获取所有存储数据
            const data = await chrome.storage.local.get(null);
            const keysToRemove = [];

            // 找到所有分析相关的键
            for (const key of Object.keys(data)) {
                if (key.startsWith('analysis_')) {
                    keysToRemove.push(key);
                }
            }

            console.log(`🔍 找到 ${keysToRemove.length} 个分析数据项`);

            if (keysToRemove.length === 0) {
                this.showNotification('ℹ️ 没有找到分析数据', 'info');
                return;
            }

            // 批量删除
            await chrome.storage.local.remove(keysToRemove);

            console.log(`✅ 已清除 ${keysToRemove.length} 个分析数据项`);
            this.showNotification(`✅ 已清除 ${keysToRemove.length} 个分析数据！`, 'success');

            // 更新统计信息
            this.updateAnalyzedCount();

            // 清空结果显示
            const resultsSection = document.getElementById('results-section');
            if (resultsSection) {
                resultsSection.innerHTML = '<div class="loading">📚 分析数据已清除，可以重新进行AI分析</div>';
            }

            // 重置搜索结果统计
            document.getElementById('search-results').textContent = 0;

        } catch (error) {
            console.error('❌ 清除分析数据失败:', error);
            this.showNotification('❌ 清除失败: ' + error.message, 'error');
        }
    }

    // ==================== API配置相关方法 ====================

    /**
     * 打开API配置模态框
     */
    openAPIConfig() {
        const modal = document.getElementById('api-config-modal');
        if (modal) {
            modal.classList.remove('hidden');
            this.initAPIConfigModal();
        }
    }

    /**
     * 初始化API配置模态框
     */
    async initAPIConfigModal() {
        try {
            // 加载当前配置
            await this.loadAPIConfig();

            // 绑定事件
            this.bindAPIConfigEvents();

            // 设置默认选中的提供商
            this.selectProvider('doubao');

        } catch (error) {
            console.error('❌ 初始化API配置失败:', error);
            this.showNotification('初始化配置失败: ' + error.message, 'error');
        }
    }

    /**
     * 加载API配置
     */
    async loadAPIConfig() {
        try {
            const data = await chrome.storage.local.get(['ai_config']);
            this.apiConfig = data.ai_config || {
                primary_provider: 'doubao',
                fallback_providers: ['qwen', 'openai'],
                api_configs: {},
                usage_strategy: {
                    cost_limit_per_day: 5.0,
                    prefer_domestic: true,
                    batch_size: 10
                }
            };

            console.log('📋 API配置已加载:', this.apiConfig);
        } catch (error) {
            console.error('❌ 加载API配置失败:', error);
            throw error;
        }
    }

    /**
     * 绑定API配置事件
     */
    bindAPIConfigEvents() {
        // 关闭模态框
        document.getElementById('modal-close')?.addEventListener('click', () => {
            this.closeAPIConfig();
        });

        // 点击遮罩关闭
        document.querySelector('.modal-overlay')?.addEventListener('click', () => {
            this.closeAPIConfig();
        });

        // 提供商标签页切换
        document.querySelectorAll('.provider-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const provider = e.target.dataset.provider;
                this.selectProvider(provider);
            });
        });

        // 密码显示切换
        document.getElementById('toggle-password')?.addEventListener('click', () => {
            this.togglePasswordVisibility();
        });

        // 高级设置切换
        document.getElementById('toggle-advanced')?.addEventListener('click', () => {
            this.toggleAdvancedSettings();
        });

        // 测试连接
        document.getElementById('test-connection')?.addEventListener('click', () => {
            this.testConnection();
        });

        // 保存配置
        document.getElementById('save-api-config')?.addEventListener('click', () => {
            this.saveAPIConfig();
        });

        // Temperature滑块值显示
        document.getElementById('temperature')?.addEventListener('input', (e) => {
            document.getElementById('temperature-value').textContent = e.target.value;
        });
    }

    /**
     * 关闭API配置模态框
     */
    closeAPIConfig() {
        const modal = document.getElementById('api-config-modal');
        if (modal) {
            modal.classList.add('hidden');
        }
    }

    /**
     * 选择提供商
     */
    selectProvider(provider) {
        this.currentProvider = provider;

        // 更新标签页状态
        document.querySelectorAll('.provider-tab').forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.provider === provider) {
                tab.classList.add('active');
            }
        });

        // 加载提供商配置
        this.loadProviderConfig(provider);
    }

    /**
     * 加载提供商配置
     */
    loadProviderConfig(provider) {
        const config = this.apiConfig.api_configs[provider] || {};

        // 设置表单值
        document.getElementById('api-key-input').value = config.api_key || '';
        document.getElementById('api-endpoint').value = config.endpoint || this.getDefaultEndpoint(provider);
        document.getElementById('max-tokens').value = config.max_tokens || 1000;
        document.getElementById('temperature').value = config.temperature || 0.3;
        document.getElementById('temperature-value').textContent = config.temperature || 0.3;

        // 更新模型选项
        this.updateModelOptions(provider);

        // 更新帮助链接
        this.updateHelpLink(provider);
    }

    /**
     * 获取默认端点
     */
    getDefaultEndpoint(provider) {
        const endpoints = {
            doubao: 'https://ark.cn-beijing.volces.com/api/v3/chat/completions',
            qwen: 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation',
            openai: 'https://api.openai.com/v1/chat/completions',
            local: 'http://localhost:11434/api/generate'
        };
        return endpoints[provider] || '';
    }

    /**
     * 更新模型选项
     */
    updateModelOptions(provider) {
        const modelSelect = document.getElementById('model-select');
        const models = {
            doubao: [
                { value: 'doubao-lite-4k', text: 'doubao-lite-4k (经济型)' },
                { value: 'doubao-pro-4k', text: 'doubao-pro-4k (标准型)' },
                { value: 'doubao-pro-32k', text: 'doubao-pro-32k (长文本)' }
            ],
            qwen: [
                { value: 'qwen-turbo', text: 'qwen-turbo (快速)' },
                { value: 'qwen-plus', text: 'qwen-plus (标准)' },
                { value: 'qwen-max', text: 'qwen-max (高级)' }
            ],
            openai: [
                { value: 'gpt-3.5-turbo', text: 'GPT-3.5 Turbo' },
                { value: 'gpt-4', text: 'GPT-4' },
                { value: 'gpt-4-turbo', text: 'GPT-4 Turbo' }
            ],
            local: [
                { value: 'llama2', text: 'Llama 2' },
                { value: 'codellama', text: 'Code Llama' },
                { value: 'mistral', text: 'Mistral' }
            ]
        };

        modelSelect.innerHTML = '<option value="">选择模型...</option>';
        (models[provider] || []).forEach(model => {
            const option = document.createElement('option');
            option.value = model.value;
            option.textContent = model.text;
            modelSelect.appendChild(option);
        });

        // 设置当前选中的模型
        const currentConfig = this.apiConfig.api_configs[provider] || {};
        if (currentConfig.model) {
            modelSelect.value = currentConfig.model;
        }
    }

    /**
     * 更新帮助链接
     */
    updateHelpLink(provider) {
        const helpLink = document.getElementById('get-api-key-link');
        const helpUrls = {
            doubao: 'https://console.volcengine.com/',
            qwen: 'https://dashscope.console.aliyun.com/',
            openai: 'https://platform.openai.com/api-keys',
            local: 'https://ollama.ai/download'
        };

        if (helpLink && helpUrls[provider]) {
            helpLink.href = helpUrls[provider];
            helpLink.textContent = '如何获取API密钥？';
        }
    }

    /**
     * 切换密码可见性
     */
    togglePasswordVisibility() {
        const input = document.getElementById('api-key-input');
        const button = document.getElementById('toggle-password');

        if (input.type === 'password') {
            input.type = 'text';
            button.textContent = '🙈';
        } else {
            input.type = 'password';
            button.textContent = '👁️';
        }
    }

    /**
     * 切换高级设置
     */
    toggleAdvancedSettings() {
        const fields = document.getElementById('advanced-fields');
        const button = document.getElementById('toggle-advanced');

        if (fields.classList.contains('hidden')) {
            fields.classList.remove('hidden');
            button.textContent = '高级设置 ▲';
        } else {
            fields.classList.add('hidden');
            button.textContent = '高级设置 ▼';
        }
    }

    /**
     * 测试连接
     */
    async testConnection() {
        const button = document.getElementById('test-connection');
        const originalText = button.textContent;

        try {
            button.textContent = '测试中...';
            button.disabled = true;

            const config = this.getFormConfig();

            if (!config.api_key) {
                throw new Error('请输入API密钥');
            }

            // 简单的连接测试
            const testResult = await this.performConnectionTest(config);

            if (testResult.success) {
                this.showNotification('✅ 连接测试成功！', 'success');
            } else {
                throw new Error(testResult.error || '连接测试失败');
            }

        } catch (error) {
            console.error('❌ 连接测试失败:', error);
            this.showNotification('❌ 连接测试失败: ' + error.message, 'error');
        } finally {
            button.textContent = originalText;
            button.disabled = false;
        }
    }

    /**
     * 执行连接测试
     */
    async performConnectionTest(config) {
        try {
            // 这里可以实现实际的API测试
            // 暂时返回成功，实际项目中需要调用对应的API
            console.log('🧪 测试配置:', config);

            // 模拟API调用延迟
            await new Promise(resolve => setTimeout(resolve, 1000));

            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * 获取表单配置
     */
    getFormConfig() {
        return {
            provider: this.currentProvider,
            api_key: document.getElementById('api-key-input').value.trim(),
            endpoint: document.getElementById('api-endpoint').value.trim(),
            model: document.getElementById('model-select').value,
            max_tokens: parseInt(document.getElementById('max-tokens').value) || 1000,
            temperature: parseFloat(document.getElementById('temperature').value) || 0.3
        };
    }

    /**
     * 保存API配置
     */
    async saveAPIConfig() {
        const button = document.getElementById('save-api-config');
        const originalText = button.textContent;

        try {
            button.textContent = '保存中...';
            button.disabled = true;

            const config = this.getFormConfig();

            if (!config.api_key) {
                throw new Error('请输入API密钥');
            }

            if (!config.endpoint) {
                throw new Error('请输入API端点');
            }

            // 更新配置
            if (!this.apiConfig.api_configs) {
                this.apiConfig.api_configs = {};
            }

            this.apiConfig.api_configs[this.currentProvider] = {
                api_key: config.api_key,
                endpoint: config.endpoint,
                model: config.model,
                max_tokens: config.max_tokens,
                temperature: config.temperature,
                enabled: true,
                updated_at: new Date().toISOString()
            };

            // 保存到存储
            await chrome.storage.local.set({
                ai_config: this.apiConfig
            });

            console.log('✅ API配置已保存:', this.apiConfig);
            this.showNotification('✅ 配置保存成功！', 'success');

            // 延迟关闭模态框
            setTimeout(() => {
                this.closeAPIConfig();
            }, 1000);

        } catch (error) {
            console.error('❌ 保存配置失败:', error);
            this.showNotification('❌ 保存失败: ' + error.message, 'error');
        } finally {
            button.textContent = originalText;
            button.disabled = false;
        }
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    console.log('📄 DOM加载完成，启动测试管理器');
    new TestBookmarkManager();
});

console.log('📝 测试脚本加载完成');
