// AI书签管理器 - 调试版本
console.log('🚀 调试版本启动');

// 全局错误捕获
window.addEventListener('error', (event) => {
    console.error('❌ 全局错误:', event.error);
    console.error('❌ 错误详情:', event.message, event.filename, event.lineno);
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('❌ 未处理的Promise拒绝:', event.reason);
});

class DebugBookmarkManager {
    constructor() {
        console.log('🔧 调试管理器初始化');
        this.bookmarks = [];
        this.currentSearchType = 'all';
        this.searchEngine = null;
        this.bookmarkCache = null;
        this.cacheTimestamp = 0;
        this.cacheExpiry = 5 * 60 * 1000; // 5分钟缓存
        this.init();
    }
    
    async init() {
        console.log('📚 开始初始化...');
        
        try {
            // 检查Chrome API
            if (!chrome || !chrome.bookmarks) {
                console.error('❌ Chrome书签API不可用');
                this.showError('Chrome书签API不可用');
                return;
            }
            
            // 检查DOM元素
            this.checkDOMElements();
            
            // 绑定事件
            this.bindEvents();

            // 初始化搜索引擎
            await this.initSearchEngine();

            // 加载书签
            await this.loadBookmarks();
            
            // 显示最近书签
            this.showRecentBookmarks();
            
            console.log('✅ 初始化完成');
            
        } catch (error) {
            console.error('❌ 初始化失败:', error);
            this.showError('初始化失败: ' + error.message);
        }
    }
    
    async initSearchEngine() {
        console.log('🔍 初始化搜索引擎...');

        try {
            // 检查搜索引擎类是否可用
            if (typeof BookmarkSearchEngine !== 'undefined') {
                this.searchEngine = new BookmarkSearchEngine();
                console.log('✅ 高级搜索引擎已初始化');
            } else {
                console.warn('⚠️ 高级搜索引擎不可用，使用基础搜索');
                this.searchEngine = null;
            }
        } catch (error) {
            console.error('❌ 搜索引擎初始化失败:', error);
            this.searchEngine = null;
        }
    }

    checkDOMElements() {
        console.log('🔍 检查DOM元素...');

        const elements = [
            'search-input',
            'search-btn',
            'results-section',
            'loading',
            'stats',
            'total-bookmarks'
        ];
        
        elements.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                console.log(`✅ 找到元素: ${id}`);
            } else {
                console.error(`❌ 缺少元素: ${id}`);
            }
        });
        
        // 检查选项按钮
        const optionBtns = document.querySelectorAll('.option-btn');
        console.log(`📊 找到 ${optionBtns.length} 个选项按钮`);
    }
    
    bindEvents() {
        console.log('🔗 绑定事件...');
        
        try {
            // 搜索按钮
            const searchBtn = document.getElementById('search-btn');
            if (searchBtn) {
                searchBtn.addEventListener('click', () => {
                    console.log('🔍 搜索按钮点击');
                    this.performSearch();
                });
                console.log('✅ 搜索按钮事件绑定成功');
            }

            // 刷新按钮
            const refreshBtn = document.getElementById('refresh-btn');
            if (refreshBtn) {
                refreshBtn.addEventListener('click', () => {
                    console.log('🔄 刷新按钮点击');
                    this.refreshBookmarks();
                });
                console.log('✅ 刷新按钮事件绑定成功');
            }

            // AI分析按钮
            const aiAnalyzeBtn = document.getElementById('ai-analyze-btn');
            if (aiAnalyzeBtn) {
                aiAnalyzeBtn.addEventListener('click', () => {
                    console.log('🤖 AI分析按钮点击');
                    this.startAIAnalysis();
                });
                console.log('✅ AI分析按钮事件绑定成功');
            }

            // 智能分类按钮
            const classifyBtn = document.getElementById('classify-btn');
            if (classifyBtn) {
                classifyBtn.addEventListener('click', () => {
                    console.log('📂 智能分类按钮点击');
                    this.startBookmarkClassification();
                });
                console.log('✅ 智能分类按钮事件绑定成功');
            }

            // 重复检测按钮
            const duplicateBtn = document.getElementById('duplicate-btn');
            if (duplicateBtn) {
                duplicateBtn.addEventListener('click', () => {
                    console.log('🔍 重复检测按钮点击');
                    this.startDuplicateDetection();
                });
                console.log('✅ 重复检测按钮事件绑定成功');
            }

            // 统计面板切换
            const statsToggle = document.getElementById('stats-toggle');
            const statsContent = document.getElementById('stats-content');
            if (statsToggle && statsContent) {
                statsToggle.addEventListener('click', () => {
                    const isVisible = statsContent.style.display !== 'none';
                    statsContent.style.display = isVisible ? 'none' : 'block';
                    statsToggle.textContent = isVisible ? '展开' : '收起';

                    if (!isVisible) {
                        this.updateStatistics();
                    }
                });
                console.log('✅ 统计面板事件绑定成功');
            }
            
            // 搜索输入框
            const searchInput = document.getElementById('search-input');
            if (searchInput) {
                searchInput.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') {
                        console.log('⌨️ 回车键搜索');
                        this.performSearch();
                    }
                });
                
                searchInput.addEventListener('input', (e) => {
                    console.log('📝 输入变化:', e.target.value);

                    // 显示搜索建议
                    this.showSearchSuggestions(e.target.value);
                });
                
                console.log('✅ 搜索输入框事件绑定成功');
            }
            
            // 选项按钮
            document.querySelectorAll('.option-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    console.log('🎯 选项按钮点击:', e.target.dataset.type);

                    // 更新按钮状态
                    document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('active'));
                    e.target.classList.add('active');

                    // 更新搜索类型
                    this.currentSearchType = e.target.dataset.type;
                    console.log('📊 搜索类型更新为:', this.currentSearchType);

                    // 如果有搜索内容，重新搜索
                    const searchInput = document.getElementById('search-input');
                    if (searchInput && searchInput.value.trim()) {
                        console.log('🔄 重新执行搜索');
                        this.performSearch();
                    }
                });
            });
            
            console.log('✅ 所有事件绑定完成');
            
        } catch (error) {
            console.error('❌ 事件绑定失败:', error);
        }
    }
    
    async loadBookmarks() {
        console.log('📖 开始加载书签...');
        const startTime = performance.now();

        try {
            // 检查缓存是否有效
            const now = Date.now();
            if (this.bookmarkCache && (now - this.cacheTimestamp) < this.cacheExpiry) {
                console.log('📦 使用缓存的书签数据');
                this.bookmarks = this.bookmarkCache;
                this.updateBookmarkStats();

                const loadTime = performance.now() - startTime;
                console.log(`⚡ 缓存加载耗时: ${loadTime.toFixed(2)}ms`);
                return;
            }

            // 从Chrome API加载书签
            const bookmarkTreeNodes = await new Promise((resolve, reject) => {
                chrome.bookmarks.getTree((result) => {
                    if (chrome.runtime.lastError) {
                        reject(new Error(chrome.runtime.lastError.message));
                    } else {
                        resolve(result);
                    }
                });
            });

            console.log('📊 书签树节点数量:', bookmarkTreeNodes.length);

            this.bookmarks = [];
            this.flattenBookmarks(bookmarkTreeNodes);

            // 更新缓存
            this.bookmarkCache = [...this.bookmarks];
            this.cacheTimestamp = now;

            const loadTime = performance.now() - startTime;
            console.log(`✅ 加载完成，共 ${this.bookmarks.length} 个书签，耗时: ${loadTime.toFixed(2)}ms`);

            // 更新统计
            this.updateBookmarkStats();

            // 设置书签变化监听器
            this.setupBookmarkListeners();

        } catch (error) {
            console.error('❌ 加载书签失败:', error);
            this.showError('加载书签失败: ' + error.message);
        }
    }
    
    flattenBookmarks(nodes, folderPath = '') {
        for (const node of nodes) {
            if (node.url) {
                // 这是一个书签
                this.bookmarks.push({
                    id: node.id,
                    title: node.title || '无标题',
                    url: node.url,
                    dateAdded: node.dateAdded || Date.now(),
                    folderPath: folderPath,
                    domain: this.extractDomain(node.url)
                });
            } else if (node.children) {
                // 这是一个文件夹
                const newPath = folderPath ? `${folderPath}/${node.title}` : node.title;
                this.flattenBookmarks(node.children, newPath);
            }
        }
    }

    extractDomain(url) {
        try {
            const urlObj = new URL(url);
            return urlObj.hostname.replace(/^www\./, '');
        } catch {
            return '';
        }
    }

    updateBookmarkStats() {
        const totalElement = document.getElementById('total-bookmarks');
        if (totalElement) {
            totalElement.textContent = this.bookmarks.length;
        }

        // 更新域名统计
        const domainStats = {};
        this.bookmarks.forEach(bookmark => {
            if (bookmark.domain) {
                domainStats[bookmark.domain] = (domainStats[bookmark.domain] || 0) + 1;
            }
        });

        console.log('📊 域名统计:', Object.keys(domainStats).length, '个不同域名');
    }

    setupBookmarkListeners() {
        // 避免重复设置监听器
        if (this.listenersSetup) return;
        this.listenersSetup = true;

        // 监听书签创建
        chrome.bookmarks.onCreated.addListener((id, bookmark) => {
            console.log('📝 书签已创建:', bookmark.title);
            this.invalidateCache();
        });

        // 监听书签删除
        chrome.bookmarks.onRemoved.addListener((id, removeInfo) => {
            console.log('🗑️ 书签已删除:', id);
            this.invalidateCache();
        });

        // 监听书签更新
        chrome.bookmarks.onChanged.addListener((id, changeInfo) => {
            console.log('✏️ 书签已更新:', id, changeInfo);
            this.invalidateCache();
        });

        // 监听书签移动
        chrome.bookmarks.onMoved.addListener((id, moveInfo) => {
            console.log('📁 书签已移动:', id);
            this.invalidateCache();
        });
    }

    invalidateCache() {
        console.log('🔄 缓存已失效，下次加载时将刷新');
        this.bookmarkCache = null;
        this.cacheTimestamp = 0;

        // 如果搜索引擎存在，也刷新它的数据
        if (this.searchEngine) {
            this.searchEngine.refresh();
        }
    }

    async refreshBookmarks() {
        console.log('🔄 手动刷新书签...');

        // 显示加载状态
        this.showLoading(true);

        try {
            // 清除缓存
            this.invalidateCache();

            // 重新加载书签
            await this.loadBookmarks();

            // 显示最近书签
            this.showRecentBookmarks();

            console.log('✅ 书签刷新完成');

        } catch (error) {
            console.error('❌ 刷新书签失败:', error);
            this.showError('刷新失败: ' + error.message);
        } finally {
            this.showLoading(false);
        }
    }

    async startAIAnalysis() {
        console.log('🤖 开始AI分析...');

        if (this.bookmarks.length === 0) {
            this.showError('没有书签可以分析');
            return;
        }

        // 确认对话框
        if (!confirm(`确定要对 ${this.bookmarks.length} 个书签进行AI分析吗？\n\n这可能需要一些时间并消耗AI服务额度。`)) {
            return;
        }

        // 禁用按钮并显示加载状态
        const aiAnalyzeBtn = document.getElementById('ai-analyze-btn');
        if (aiAnalyzeBtn) {
            aiAnalyzeBtn.disabled = true;
            aiAnalyzeBtn.textContent = '⏳';
        }

        this.showLoading(true);

        try {
            // 发送批量分析请求到background script
            const response = await chrome.runtime.sendMessage({
                action: 'batch_analyze_bookmarks',
                bookmarks: this.bookmarks,
                options: {
                    batchSize: 3, // 小批量处理，避免API限制
                    delay: 2000   // 2秒延迟
                }
            });

            if (response && response.success) {
                const { successful, failed, total } = response;
                this.showAnalysisResults(successful, failed, total);

                // 刷新书签显示
                this.showRecentBookmarks();

            } else {
                this.showError('AI分析失败: ' + (response?.error || '未知错误'));
            }

        } catch (error) {
            console.error('❌ AI分析失败:', error);
            this.showError('AI分析失败: ' + error.message);
        } finally {
            // 恢复按钮状态
            if (aiAnalyzeBtn) {
                aiAnalyzeBtn.disabled = false;
                aiAnalyzeBtn.textContent = '🤖';
            }
            this.showLoading(false);
        }
    }

    showAnalysisResults(successful, failed, total) {
        const message = `🎉 AI分析完成！\n\n✅ 成功: ${successful} 个\n❌ 失败: ${failed} 个\n📊 总计: ${total} 个`;

        // 创建结果弹窗
        const modal = document.createElement('div');
        modal.className = 'analysis-result-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>🤖 AI分析结果</h3>
                    <button class="modal-close" onclick="this.closest('.analysis-result-modal').remove()">×</button>
                </div>
                <div class="modal-body">
                    <div class="analysis-stats">
                        <div class="stat-item success">
                            <div class="stat-number">${successful}</div>
                            <div class="stat-label">成功分析</div>
                        </div>
                        <div class="stat-item error">
                            <div class="stat-number">${failed}</div>
                            <div class="stat-label">分析失败</div>
                        </div>
                        <div class="stat-item total">
                            <div class="stat-number">${total}</div>
                            <div class="stat-label">总计书签</div>
                        </div>
                    </div>
                    <div class="analysis-message">
                        ${successful > 0 ? '✨ 您的书签现在有了智能分类和标签！' : ''}
                        ${failed > 0 ? '⚠️ 部分书签分析失败，可能是网络问题或API限制。' : ''}
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn primary" onclick="this.closest('.analysis-result-modal').remove()">确定</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // 3秒后自动关闭
        setTimeout(() => {
            if (modal.parentNode) {
                modal.remove();
            }
        }, 10000);
    }

    async startBookmarkClassification() {
        console.log('📂 开始智能分类...');

        if (this.bookmarks.length === 0) {
            this.showError('没有书签可以分类');
            return;
        }

        // 确认对话框
        if (!confirm(`确定要对 ${this.bookmarks.length} 个书签进行智能分类吗？\n\n这将根据AI分析结果自动创建分类文件夹并移动书签。`)) {
            return;
        }

        // 禁用按钮并显示加载状态
        const classifyBtn = document.getElementById('classify-btn');
        if (classifyBtn) {
            classifyBtn.disabled = true;
            classifyBtn.textContent = '⏳';
        }

        this.showLoading(true);

        try {
            // 发送批量分类请求到background script
            const response = await chrome.runtime.sendMessage({
                action: 'batch_classify_bookmarks',
                bookmarks: this.bookmarks
            });

            if (response && response.success) {
                const { successful, failed, total } = response;
                this.showClassificationResults(successful, failed, total);

                // 刷新书签显示
                await this.refreshBookmarks();

            } else {
                this.showError('智能分类失败: ' + (response?.error || '未知错误'));
            }

        } catch (error) {
            console.error('❌ 智能分类失败:', error);
            this.showError('智能分类失败: ' + error.message);
        } finally {
            // 恢复按钮状态
            if (classifyBtn) {
                classifyBtn.disabled = false;
                classifyBtn.textContent = '📂';
            }
            this.showLoading(false);
        }
    }

    showClassificationResults(successful, failed, total) {
        const message = `🎉 智能分类完成！\n\n✅ 成功分类: ${successful} 个\n❌ 分类失败: ${failed} 个\n📊 总计: ${total} 个`;

        // 创建结果弹窗
        const modal = document.createElement('div');
        modal.className = 'classification-result-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>📂 智能分类结果</h3>
                    <button class="modal-close" onclick="this.closest('.classification-result-modal').remove()">×</button>
                </div>
                <div class="modal-body">
                    <div class="classification-stats">
                        <div class="stat-item success">
                            <div class="stat-number">${successful}</div>
                            <div class="stat-label">成功分类</div>
                        </div>
                        <div class="stat-item error">
                            <div class="stat-number">${failed}</div>
                            <div class="stat-label">分类失败</div>
                        </div>
                        <div class="stat-item total">
                            <div class="stat-number">${total}</div>
                            <div class="stat-label">总计书签</div>
                        </div>
                    </div>
                    <div class="classification-message">
                        ${successful > 0 ? '✨ 您的书签已按类别自动整理到相应文件夹中！' : ''}
                        ${failed > 0 ? '⚠️ 部分书签分类失败，可能是缺少AI分析结果或权限问题。' : ''}
                        <br><br>
                        📁 请查看书签栏中的"AI智能分类"文件夹
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn primary" onclick="this.closest('.classification-result-modal').remove()">确定</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // 10秒后自动关闭
        setTimeout(() => {
            if (modal.parentNode) {
                modal.remove();
            }
        }, 15000);
    }

    async startDuplicateDetection() {
        console.log('🔍 开始重复检测...');

        if (this.bookmarks.length === 0) {
            this.showError('没有书签可以检测');
            return;
        }

        // 确认对话框
        if (!confirm(`确定要检测 ${this.bookmarks.length} 个书签中的重复项吗？\n\n这可能需要一些时间。`)) {
            return;
        }

        // 禁用按钮并显示加载状态
        const duplicateBtn = document.getElementById('duplicate-btn');
        if (duplicateBtn) {
            duplicateBtn.disabled = true;
            duplicateBtn.textContent = '⏳';
        }

        this.showLoading(true);

        try {
            // 发送重复检测请求到background script
            const response = await chrome.runtime.sendMessage({
                action: 'detect_duplicates',
                bookmarks: this.bookmarks
            });

            if (response && response.success) {
                this.showDuplicateResults(response.duplicate_groups, response.stats);
            } else {
                this.showError('重复检测失败: ' + (response?.error || '未知错误'));
            }

        } catch (error) {
            console.error('❌ 重复检测失败:', error);
            this.showError('重复检测失败: ' + error.message);
        } finally {
            // 恢复按钮状态
            if (duplicateBtn) {
                duplicateBtn.disabled = false;
                duplicateBtn.textContent = '🔍';
            }
            this.showLoading(false);
        }
    }

    showDuplicateResults(duplicateGroups, stats) {
        console.log('📊 显示重复检测结果:', duplicateGroups.length, '组');

        if (duplicateGroups.length === 0) {
            // 没有发现重复
            const modal = document.createElement('div');
            modal.className = 'duplicate-result-modal';
            modal.innerHTML = `
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>🎉 检测完成</h3>
                        <button class="modal-close" onclick="this.closest('.duplicate-result-modal').remove()">×</button>
                    </div>
                    <div class="modal-body">
                        <div class="no-duplicates-message">
                            <div class="success-icon">✅</div>
                            <h4>恭喜！没有发现重复书签</h4>
                            <p>您的 ${this.bookmarks.length} 个书签都是唯一的。</p>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn primary" onclick="this.closest('.duplicate-result-modal').remove()">确定</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
            return;
        }

        // 显示重复组列表
        const modal = document.createElement('div');
        modal.className = 'duplicate-result-modal';
        modal.innerHTML = `
            <div class="modal-content duplicate-modal-large">
                <div class="modal-header">
                    <h3>🔍 发现 ${duplicateGroups.length} 组重复书签</h3>
                    <button class="modal-close" onclick="this.closest('.duplicate-result-modal').remove()">×</button>
                </div>
                <div class="modal-body">
                    <div class="duplicate-stats">
                        <div class="stat-item">
                            <div class="stat-number">${duplicateGroups.length}</div>
                            <div class="stat-label">重复组</div>
                        </div>
                        <div class="stat-item">
                            <div class="stat-number">${stats.total_duplicates}</div>
                            <div class="stat-label">重复书签</div>
                        </div>
                        <div class="stat-item">
                            <div class="stat-number">${stats.potential_savings}</div>
                            <div class="stat-label">可清理</div>
                        </div>
                    </div>
                    <div class="duplicate-groups">
                        ${duplicateGroups.map((group, index) => this.renderDuplicateGroup(group, index)).join('')}
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn secondary" onclick="this.closest('.duplicate-result-modal').remove()">关闭</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // 绑定删除按钮事件
        this.bindDuplicateActions(modal, duplicateGroups);
    }

    renderDuplicateGroup(group, index) {
        const recommended = group.bookmarks[0]; // 简化：推荐第一个

        return `
            <div class="duplicate-group" data-group-id="${group.id}">
                <div class="group-header">
                    <h4>重复组 ${index + 1} (${group.similarity_type})</h4>
                    <span class="group-count">${group.bookmarks.length} 个书签</span>
                </div>
                <div class="group-bookmarks">
                    ${group.bookmarks.map((bookmark, bIndex) => `
                        <div class="duplicate-bookmark ${bookmark.id === recommended.id ? 'recommended' : ''}" data-bookmark-id="${bookmark.id}">
                            <div class="bookmark-info">
                                <div class="bookmark-title">${this.escapeHtml(bookmark.title)}</div>
                                <div class="bookmark-url">${this.escapeHtml(bookmark.url)}</div>
                                <div class="bookmark-meta">
                                    添加时间: ${new Date(bookmark.dateAdded).toLocaleDateString()}
                                    ${bookmark.folderPath ? ` | 文件夹: ${bookmark.folderPath}` : ''}
                                </div>
                            </div>
                            <div class="bookmark-actions">
                                ${bookmark.id === recommended.id ?
                                    '<span class="recommended-badge">推荐保留</span>' :
                                    `<button class="btn-remove" onclick="window.popupManager.removeDuplicate('${group.id}', '${bookmark.id}')">删除</button>`
                                }
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    bindDuplicateActions(modal, duplicateGroups) {
        // 将当前实例绑定到window，以便在onclick中访问
        window.popupManager = this;
        window.duplicateGroups = duplicateGroups;
    }

    async removeDuplicate(groupId, bookmarkId) {
        console.log('🗑️ 删除重复书签:', groupId, bookmarkId);

        const group = window.duplicateGroups.find(g => g.id === groupId);
        if (!group) {
            this.showError('找不到重复组');
            return;
        }

        if (!confirm('确定要删除这个重复书签吗？此操作不可撤销。')) {
            return;
        }

        try {
            // 找到推荐保留的书签
            const keepBookmark = group.bookmarks[0]; // 简化实现

            const response = await chrome.runtime.sendMessage({
                action: 'remove_duplicates',
                duplicateGroup: group,
                keepBookmarkId: keepBookmark.id
            });

            if (response && response.success) {
                // 刷新显示
                document.querySelector('.duplicate-result-modal').remove();
                await this.refreshBookmarks();

                this.showNotification(`✅ 已删除 ${response.removed_count} 个重复书签`, 'success');
            } else {
                this.showError('删除失败: ' + (response?.error || '未知错误'));
            }

        } catch (error) {
            console.error('❌ 删除重复书签失败:', error);
            this.showError('删除失败: ' + error.message);
        }
    }

    showNotification(message, type = 'info') {
        // 简单的通知实现
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            border-radius: 6px;
            color: white;
            font-size: 14px;
            z-index: 10001;
            ${type === 'success' ? 'background: #10b981;' :
              type === 'error' ? 'background: #ef4444;' : 'background: #6b7280;'}
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 3000);
    }

    async updateStatistics() {
        console.log('📊 更新统计数据...');

        try {
            // 基础统计
            const totalBookmarks = this.bookmarks.length;
            document.getElementById('total-bookmarks-stat').textContent = totalBookmarks;

            // 获取AI分析统计
            const analysisResults = await this.getAnalysisResults();
            document.getElementById('analyzed-bookmarks-stat').textContent = analysisResults.length;

            // 获取分类统计
            const classificationStats = await this.getClassificationStats();
            document.getElementById('classified-bookmarks-stat').textContent = classificationStats.total || 0;

            // 获取重复检测统计
            const duplicateStats = await this.getDuplicateStats();
            document.getElementById('duplicate-groups-stat').textContent = duplicateStats.groups || 0;

            // 更新图表
            this.updateCategoryChart(analysisResults);
            this.updateDomainChart();

        } catch (error) {
            console.error('❌ 更新统计失败:', error);
        }
    }

    async getClassificationStats() {
        try {
            const data = await chrome.storage.local.get(['classification_stats']);
            return data.classification_stats || {};
        } catch (error) {
            console.error('获取分类统计失败:', error);
            return {};
        }
    }

    async getDuplicateStats() {
        try {
            const data = await chrome.storage.local.get(['duplicate_detection_results']);
            const results = data.duplicate_detection_results || {};
            return {
                groups: results.stats?.total_groups || 0,
                duplicates: results.stats?.total_duplicates || 0
            };
        } catch (error) {
            console.error('获取重复统计失败:', error);
            return {};
        }
    }

    updateCategoryChart(analysisResults) {
        const categoryChart = document.getElementById('category-chart');
        if (!categoryChart) return;

        // 统计各类别数量
        const categoryStats = {};
        analysisResults.forEach(analysis => {
            if (analysis.category) {
                categoryStats[analysis.category] = (categoryStats[analysis.category] || 0) + 1;
            }
        });

        if (Object.keys(categoryStats).length === 0) {
            categoryChart.innerHTML = '<div class="chart-placeholder">暂无分类数据</div>';
            return;
        }

        // 排序并取前8个
        const sortedCategories = Object.entries(categoryStats)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8);

        const maxCount = Math.max(...sortedCategories.map(([, count]) => count));

        const chartHtml = sortedCategories.map(([category, count]) => {
            const percentage = (count / maxCount) * 100;
            return `
                <div class="chart-bar">
                    <div class="chart-label">${category}</div>
                    <div class="chart-bar-fill" style="width: ${percentage}%"></div>
                    <div class="chart-value">${count}</div>
                </div>
            `;
        }).join('');

        categoryChart.innerHTML = chartHtml;
    }

    updateDomainChart() {
        const domainChart = document.getElementById('domain-chart');
        if (!domainChart) return;

        // 统计各域名数量
        const domainStats = {};
        this.bookmarks.forEach(bookmark => {
            const domain = this.extractDomain(bookmark.url);
            if (domain) {
                domainStats[domain] = (domainStats[domain] || 0) + 1;
            }
        });

        if (Object.keys(domainStats).length === 0) {
            domainChart.innerHTML = '<div class="chart-placeholder">暂无域名数据</div>';
            return;
        }

        // 排序并取前10个
        const sortedDomains = Object.entries(domainStats)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10);

        const maxCount = Math.max(...sortedDomains.map(([, count]) => count));

        const chartHtml = sortedDomains.map(([domain, count]) => {
            const percentage = (count / maxCount) * 100;
            return `
                <div class="chart-bar">
                    <div class="chart-label">${domain}</div>
                    <div class="chart-bar-fill" style="width: ${percentage}%"></div>
                    <div class="chart-value">${count}</div>
                </div>
            `;
        }).join('');

        domainChart.innerHTML = chartHtml;
    }

    extractDomain(url) {
        try {
            const urlObj = new URL(url);
            return urlObj.hostname.replace(/^www\./, '');
        } catch {
            return '';
        }
    }
    
    async performSearch() {
        console.log('🔍 开始搜索...');
        
        const searchInput = document.getElementById('search-input');
        if (!searchInput) {
            console.error('❌ 找不到搜索输入框');
            return;
        }
        
        const query = searchInput.value.trim();
        console.log(`📝 搜索查询: "${query}"`);
        console.log(`📊 当前书签数量: ${this.bookmarks.length}`);
        console.log(`🎯 搜索类型: ${this.currentSearchType}`);
        
        if (!query) {
            console.log('📝 查询为空，显示最近书签');
            this.showRecentBookmarks();
            return;
        }
        
        this.showLoading(true);
        
        try {
            let results = [];

            // 使用高级搜索引擎（如果可用）
            if (this.searchEngine) {
                console.log('🚀 使用高级搜索引擎');
                const searchOptions = {
                    searchType: this.currentSearchType,
                    page: 1,
                    pageSize: 50
                };

                const searchResult = this.searchEngine.search(query, searchOptions);
                results = searchResult.results;

                console.log(`🎯 高级搜索结果: ${results.length} 个，耗时: ${searchResult.searchTime}ms`);
            } else {
                // 回退到基础搜索
                console.log('📝 使用基础搜索');
                switch (this.currentSearchType) {
                    case 'title':
                        results = this.searchByTitle(query);
                        break;
                    case 'url':
                        results = this.searchByUrl(query);
                        break;
                    case 'ai':
                        results = await this.aiSearch(query);
                        break;
                    default:
                        results = this.searchAll(query);
                }
            }
            
            console.log(`✅ 搜索完成，找到 ${results.length} 个结果`);
            this.displayResults(results);
            
        } catch (error) {
            console.error('❌ 搜索失败:', error);
            this.showError('搜索失败: ' + error.message);
        } finally {
            this.showLoading(false);
        }
    }
    
    searchByTitle(query) {
        const lowerQuery = query.toLowerCase();
        const results = this.bookmarks.filter(bookmark => 
            bookmark.title.toLowerCase().includes(lowerQuery)
        );
        console.log(`🎯 标题搜索结果: ${results.length} 个`);
        return results;
    }
    
    searchByUrl(query) {
        const lowerQuery = query.toLowerCase();
        const results = this.bookmarks.filter(bookmark => 
            bookmark.url.toLowerCase().includes(lowerQuery)
        );
        console.log(`🎯 URL搜索结果: ${results.length} 个`);
        return results;
    }
    
    searchAll(query) {
        const lowerQuery = query.toLowerCase();
        const results = this.bookmarks.filter(bookmark => 
            bookmark.title.toLowerCase().includes(lowerQuery) ||
            bookmark.url.toLowerCase().includes(lowerQuery)
        );
        console.log(`🎯 全部搜索结果: ${results.length} 个`);
        return results;
    }
    
    async aiSearch(query) {
        console.log('🤖 开始AI搜索:', query);

        try {
            // 获取所有书签的AI分析结果
            const analysisResults = await this.getAnalysisResults();

            if (analysisResults.length === 0) {
                console.log('📝 没有AI分析结果，使用普通搜索');
                return this.searchAll(query);
            }

            const queryLower = query.toLowerCase();
            const results = [];

            // 在AI分析结果中搜索
            for (const analysis of analysisResults) {
                const bookmark = this.bookmarks.find(b => b.id === analysis.bookmark_id);
                if (!bookmark) continue;

                let matchScore = 0;
                let matchedFields = [];

                // 搜索类别
                if (analysis.category && analysis.category.toLowerCase().includes(queryLower)) {
                    matchScore += 100;
                    matchedFields.push('category');
                }

                // 搜索标签
                if (analysis.tags && analysis.tags.some(tag => tag.toLowerCase().includes(queryLower))) {
                    matchScore += 80;
                    matchedFields.push('tags');
                }

                // 搜索描述
                if (analysis.description && analysis.description.toLowerCase().includes(queryLower)) {
                    matchScore += 60;
                    matchedFields.push('description');
                }

                // 搜索内容类型
                if (analysis.type && analysis.type.toLowerCase().includes(queryLower)) {
                    matchScore += 40;
                    matchedFields.push('type');
                }

                // 如果有匹配，添加到结果中
                if (matchScore > 0) {
                    results.push({
                        ...bookmark,
                        matchScore,
                        matchedFields,
                        aiAnalysis: analysis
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

    async getAnalysisResults() {
        try {
            // 获取所有以 'analysis_' 开头的存储项
            const data = await chrome.storage.local.get(null);
            const analysisResults = [];

            for (const [key, value] of Object.entries(data)) {
                if (key.startsWith('analysis_') && value.bookmark_id) {
                    analysisResults.push(value);
                }
            }

            return analysisResults;
        } catch (error) {
            console.error('获取分析结果失败:', error);
            return [];
        }
    }
    
    async showRecentBookmarks() {
        console.log('📅 显示最近书签...');
        const recent = [...this.bookmarks]
            .sort((a, b) => b.dateAdded - a.dateAdded)
            .slice(0, 10);

        // 为最近书签加载AI分析结果
        const analysisResults = await this.getAnalysisResults();
        const recentWithAI = recent.map(bookmark => {
            const analysis = analysisResults.find(a => a.bookmark_id === bookmark.id);
            return {
                ...bookmark,
                aiAnalysis: analysis
            };
        });

        console.log(`📊 最近书签数量: ${recentWithAI.length}`);
        this.displayResults(recentWithAI);

        // 更新统计数据
        this.updateStatistics();
    }
    
    displayResults(results) {
        console.log(`📋 显示 ${results.length} 个结果`);
        
        const container = document.getElementById('results-section');
        if (!container) {
            console.error('❌ 找不到结果容器');
            return;
        }
        
        if (results.length === 0) {
            container.innerHTML = '<div class="no-results">📚 暂无结果</div>';
            return;
        }
        
        const html = results.map(bookmark => {
            const aiAnalysis = bookmark.aiAnalysis;
            const hasAI = aiAnalysis && (aiAnalysis.category || aiAnalysis.tags);

            return `
                <div class="result-item" data-url="${bookmark.url}">
                    <div class="result-favicon-container">
                        <div class="result-favicon-placeholder">🔗</div>
                    </div>
                    <div class="result-content">
                        <div class="result-title">${this.escapeHtml(bookmark.title)}</div>
                        <div class="result-url">${this.escapeHtml(bookmark.url)}</div>
                        ${hasAI ? `
                            <div class="result-ai-info">
                                ${aiAnalysis.category ? `<span class="ai-category">📂 ${this.escapeHtml(aiAnalysis.category)}</span>` : ''}
                                ${aiAnalysis.tags && aiAnalysis.tags.length > 0 ? `
                                    <div class="ai-tags">
                                        ${aiAnalysis.tags.map(tag => `<span class="ai-tag">#${this.escapeHtml(tag)}</span>`).join('')}
                                    </div>
                                ` : ''}
                                ${aiAnalysis.description ? `<div class="ai-description">${this.escapeHtml(aiAnalysis.description)}</div>` : ''}
                            </div>
                        ` : ''}
                    </div>
                    ${hasAI ? '<div class="ai-indicator">🤖</div>' : ''}
                </div>
            `;
        }).join('');
        
        container.innerHTML = html;

        // 安全地加载favicon
        this.loadFavicons(container, results);
        
        // 绑定点击事件
        container.querySelectorAll('.result-item').forEach((item, index) => {
            item.addEventListener('click', () => {
                const url = item.dataset.url;
                console.log(`🔗 点击第${index + 1}个结果:`, url);

                // 检查Chrome API是否可用
                if (!chrome || !chrome.tabs) {
                    console.error('❌ Chrome tabs API不可用');
                    this.showError('无法打开链接：权限不足');
                    return;
                }

                try {
                    console.log('📂 正在创建新标签页...');
                    chrome.tabs.create({ url }, (tab) => {
                        if (chrome.runtime.lastError) {
                            console.error('❌ 创建标签页失败:', chrome.runtime.lastError.message);
                            this.showError('打开链接失败: ' + chrome.runtime.lastError.message);
                        } else {
                            console.log('✅ 标签页创建成功:', tab.id);
                            window.close();
                        }
                    });
                } catch (error) {
                    console.error('❌ 打开链接异常:', error);
                    this.showError('打开链接异常: ' + error.message);
                }
            });
        });
        
        console.log('✅ 结果显示完成');
    }

    // 安全地加载favicon
    loadFavicons(container, results) {
        console.log('🎨 开始加载favicon');

        const faviconContainers = container.querySelectorAll('.result-favicon-container');

        faviconContainers.forEach((faviconContainer, index) => {
            const bookmark = results[index];
            if (!bookmark || !bookmark.url) return;

            try {
                // 尝试从URL获取域名
                const url = new URL(bookmark.url);
                const domain = url.hostname;

                // 使用Google的favicon服务（更可靠）
                const faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=16`;

                // 创建img元素
                const img = document.createElement('img');
                img.className = 'result-favicon';
                img.src = faviconUrl;
                img.alt = 'favicon';

                // 处理加载成功
                img.addEventListener('load', () => {
                    faviconContainer.innerHTML = '';
                    faviconContainer.appendChild(img);
                });

                // 处理加载失败
                img.addEventListener('error', () => {
                    console.log(`⚠️ favicon加载失败: ${domain}`);
                    // 保持默认的🔗图标
                });

            } catch (error) {
                console.log(`⚠️ URL解析失败: ${bookmark.url}`, error);
                // 保持默认的🔗图标
            }
        });
    }

    showLoading(show) {
        const loading = document.getElementById('loading');
        if (loading) {
            loading.style.display = show ? 'block' : 'none';
        }
    }
    
    showError(message) {
        console.error('❌ 显示错误:', message);
        const container = document.getElementById('results-section');
        if (container) {
            container.innerHTML = `<div class="error">❌ ${message}</div>`;
        }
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
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    console.log('📄 DOM加载完成，启动调试管理器');
    new DebugBookmarkManager();
});

console.log('📝 调试脚本加载完成');
