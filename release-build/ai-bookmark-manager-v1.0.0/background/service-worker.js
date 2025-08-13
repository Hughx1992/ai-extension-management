/**
 * Service Worker - 后台服务
 * 处理书签监听、AI分析调度、数据同步等后台任务
 */

// 导入核心模块（注意：Service Worker中需要使用importScripts）
// 这些文件我们稍后创建
let aiServiceManager = null;
let bookmarkAnalyzer = null;
let costTracker = null;

class BookmarkServiceWorker {
    constructor() {
        this.analysisQueue = [];
        this.isProcessing = false;
        this.isAnalyzing = false;
        this.currentAnalysis = null;
        
        this.initializeEventListeners();
        this.initializeExtension();
    }

    /**
     * 初始化事件监听器
     */
    initializeEventListeners() {
        // 扩展安装事件
        chrome.runtime.onInstalled.addListener(this.handleInstalled.bind(this));
        
        // 书签变化监听
        chrome.bookmarks.onCreated.addListener(this.handleBookmarkCreated.bind(this));
        chrome.bookmarks.onChanged.addListener(this.handleBookmarkChanged.bind(this));
        chrome.bookmarks.onRemoved.addListener(this.handleBookmarkRemoved.bind(this));
        
        // 消息监听
        chrome.runtime.onMessage.addListener(this.handleMessage.bind(this));
        
        // 快捷键命令
        chrome.commands.onCommand.addListener(this.handleCommand.bind(this));
        
        // 右键菜单
        chrome.contextMenus.onClicked.addListener(this.handleContextMenu.bind(this));
        
        // 定时任务
        chrome.alarms.onAlarm.addListener(this.handleAlarm.bind(this));
    }

    /**
     * 初始化扩展
     */
    async initializeExtension() {
        try {
            // 初始化核心模块
            await this.initializeModules();
            
            console.log('Service Worker初始化完成');
        } catch (error) {
            console.error('Service Worker初始化失败:', error);
        }
    }

    /**
     * 初始化核心模块
     */
    async initializeModules() {
        // TODO: 这里需要等待我们创建具体的模块文件
        // aiServiceManager = new AIServiceManager();
        // bookmarkAnalyzer = new BookmarkAnalyzer();
        // costTracker = new CostTracker();
        
        console.log('核心模块初始化完成');
    }

    /**
     * 扩展安装处理
     */
    async handleInstalled(details) {
        console.log('扩展安装事件:', details);
        
        if (details.reason === 'install') {
            // 首次安装
            await this.setupFirstInstall();
        } else if (details.reason === 'update') {
            // 更新处理
            await this.handleUpdate(details.previousVersion);
        }
    }

    /**
     * 首次安装设置
     */
    async setupFirstInstall() {
        try {
            // 创建右键菜单
            await this.createContextMenus();
            
            // 设置默认配置
            await this.setDefaultConfig();
            
            // 显示欢迎通知
            chrome.notifications.create({
                type: 'basic',
                iconUrl: '../icons/icon48.png',
                title: 'AI书签管理器',
                message: '安装成功！点击扩展图标开始使用 🎉'
            });

            // 打开设置页面
            chrome.tabs.create({ url: chrome.runtime.getURL('options/options.html') });
            
            console.log('首次安装设置完成');
        } catch (error) {
            console.error('首次安装设置失败:', error);
        }
    }

    /**
     * 创建右键菜单
     */
    async createContextMenus() {
        // 清除现有菜单
        chrome.contextMenus.removeAll();
        
        // 创建新菜单
        chrome.contextMenus.create({
            id: 'analyze-bookmark',
            title: '🤖 AI分析此页面',
            contexts: ['page']
        });

        chrome.contextMenus.create({
            id: 'quick-bookmark',
            title: '⭐ 快速收藏',
            contexts: ['page']
        });
    }

    /**
     * 设置默认配置
     */
    async setDefaultConfig() {
        const defaultConfig = {
            ai_config: {
                primary_provider: 'doubao',
                fallback_providers: ['qwen', 'local'],
                api_configs: {},
                usage_strategy: {
                    cost_limit_per_day: 5.0,
                    cost_limit_per_month: 100.0,
                    prefer_domestic: true,
                    batch_size: 10,
                    retry_count: 3
                }
            },
            analysis_settings: {
                auto_analyze: true,
                analysis_depth: 'standard',
                batch_size: 10,
                enable_notifications: true
            },
            user_settings: {
                theme: 'light',
                language: 'zh-CN',
                show_notifications: true
            }
        };

        await chrome.storage.local.set(defaultConfig);
        console.log('默认配置设置完成');
    }

    /**
     * 书签创建处理
     */
    async handleBookmarkCreated(id, bookmark) {
        console.log('新书签创建:', bookmark);
        
        try {
            // 检查是否启用自动分析
            const settings = await chrome.storage.local.get(['analysis_settings']);
            if (settings.analysis_settings?.auto_analyze) {
                // 添加到分析队列
                this.addToAnalysisQueue(bookmark);
            }
        } catch (error) {
            console.error('处理新书签失败:', error);
        }
    }

    /**
     * 书签变化处理
     */
    async handleBookmarkChanged(id, changeInfo) {
        console.log('书签变化:', id, changeInfo);
        
        if (changeInfo.title || changeInfo.url) {
            try {
                // 标题或URL变化，重新分析
                const bookmarks = await chrome.bookmarks.get(id);
                if (bookmarks.length > 0) {
                    this.addToAnalysisQueue(bookmarks[0]);
                }
            } catch (error) {
                console.error('处理书签变化失败:', error);
            }
        }
    }

    /**
     * 书签删除处理
     */
    async handleBookmarkRemoved(id, removeInfo) {
        console.log('书签删除:', id);
        
        try {
            // 清理相关分析数据
            await this.removeAnalysisData(id);
        } catch (error) {
            console.error('清理书签数据失败:', error);
        }
    }

    /**
     * 消息处理
     */
    async handleMessage(request, sender, sendResponse) {
        try {
            console.log('收到消息:', request);
            
            switch (request.action) {
                case 'get_ai_status':
                    const status = await this.getAIStatus();
                    sendResponse({ success: true, status });
                    break;
                    
                case 'analyze_all_bookmarks':
                    const result = await this.startBatchAnalysis(request.bookmarks);
                    sendResponse({ success: true, result });
                    break;
                    
                case 'cancel_analysis':
                    await this.cancelAnalysis();
                    sendResponse({ success: true });
                    break;
                    
                case 'search_bookmarks':
                    const searchResult = await this.searchBookmarks(request.query, request.filters);
                    sendResponse({ success: true, result: searchResult });
                    break;
                    
                case 'update_ai_config':
                    await this.updateAIConfig(request.config);
                    sendResponse({ success: true });
                    break;

                case 'test_message':
                    // 处理测试消息
                    sendResponse({
                        success: true,
                        message: 'Service Worker响应正常',
                        timestamp: new Date().toISOString(),
                        data: request.data
                    });
                    break;

                default:
                    sendResponse({ success: false, error: 'Unknown action: ' + request.action });
            }
        } catch (error) {
            console.error('消息处理错误:', error);
            sendResponse({ success: false, error: error.message });
        }
        
        return true; // 保持消息通道开放
    }

    /**
     * 获取AI服务状态
     */
    async getAIStatus() {
        try {
            // 检查AI配置
            const config = await chrome.storage.local.get(['ai_config']);
            if (!config.ai_config?.api_configs || Object.keys(config.ai_config.api_configs).length === 0) {
                return '未配置';
            }

            // 检查是否正在分析
            if (this.isAnalyzing) {
                return '分析中';
            }

            return '就绪';
        } catch (error) {
            console.error('获取AI状态失败:', error);
            return '错误';
        }
    }

    /**
     * 开始批量分析
     */
    async startBatchAnalysis(bookmarks) {
        if (this.isAnalyzing) {
            throw new Error('分析正在进行中');
        }

        this.isAnalyzing = true;
        this.currentAnalysis = {
            bookmarks: bookmarks,
            current: 0,
            total: bookmarks.length,
            startTime: Date.now()
        };

        // 开始处理
        this.processBatchAnalysis();
        
        return { message: '批量分析已开始' };
    }

    /**
     * 处理批量分析
     */
    async processBatchAnalysis() {
        if (!this.currentAnalysis || !this.isAnalyzing) {
            return;
        }

        const { bookmarks, current, total } = this.currentAnalysis;
        
        try {
            for (let i = current; i < total && this.isAnalyzing; i++) {
                const bookmark = bookmarks[i];
                
                // 更新进度
                this.currentAnalysis.current = i + 1;
                
                // 发送进度更新
                this.sendProgressUpdate(i + 1, total, bookmark.title);
                
                // 模拟分析过程（实际应该调用AI服务）
                await this.simulateAnalysis(bookmark);
                
                // 保存分析结果
                await this.saveAnalysisResult(bookmark.id, {
                    category: 'work', // 模拟结果
                    description: '这是一个模拟的分析结果',
                    tags: ['模拟', '测试'],
                    analyzed_at: new Date().toISOString()
                });
                
                // 添加延迟避免过快处理
                await this.delay(500);
            }
            
            // 分析完成
            this.completeAnalysis();
            
        } catch (error) {
            console.error('批量分析失败:', error);
            this.sendAnalysisError(error.message);
            this.isAnalyzing = false;
            this.currentAnalysis = null;
        }
    }

    /**
     * 模拟分析过程
     */
    async simulateAnalysis(bookmark) {
        // 这里应该调用实际的AI分析服务
        // 现在只是模拟延迟
        await this.delay(Math.random() * 1000 + 500);
        
        console.log('模拟分析书签:', bookmark.title);
    }

    /**
     * 发送进度更新
     */
    sendProgressUpdate(current, total, currentItem) {
        chrome.runtime.sendMessage({
            type: 'analysis_progress',
            current: current,
            total: total,
            currentItem: currentItem
        }).catch(() => {
            // 忽略发送失败（popup可能已关闭）
        });
    }

    /**
     * 完成分析
     */
    completeAnalysis() {
        this.isAnalyzing = false;
        
        chrome.runtime.sendMessage({
            type: 'analysis_completed',
            total: this.currentAnalysis?.total || 0,
            duration: Date.now() - (this.currentAnalysis?.startTime || 0)
        }).catch(() => {
            // 忽略发送失败
        });
        
        this.currentAnalysis = null;
        
        // 显示完成通知
        chrome.notifications.create({
            type: 'basic',
            iconUrl: '../icons/icon48.png',
            title: 'AI分析完成',
            message: '所有书签分析完成！'
        });
    }

    /**
     * 发送分析错误
     */
    sendAnalysisError(error) {
        chrome.runtime.sendMessage({
            type: 'analysis_error',
            error: error
        }).catch(() => {
            // 忽略发送失败
        });
    }

    /**
     * 取消分析
     */
    async cancelAnalysis() {
        this.isAnalyzing = false;
        this.currentAnalysis = null;
        console.log('分析已取消');
    }

    /**
     * 保存分析结果
     */
    async saveAnalysisResult(bookmarkId, result) {
        try {
            const data = await chrome.storage.local.get(['bookmark_analysis']);
            const analysis = data.bookmark_analysis || {};
            
            analysis[bookmarkId] = result;
            
            await chrome.storage.local.set({ bookmark_analysis: analysis });
            
            // 更新最近结果
            await this.updateRecentResults(bookmarkId, result);
        } catch (error) {
            console.error('保存分析结果失败:', error);
        }
    }

    /**
     * 更新最近结果
     */
    async updateRecentResults(bookmarkId, result) {
        try {
            const data = await chrome.storage.local.get(['recent_analysis_results']);
            const recent = data.recent_analysis_results || [];
            
            // 添加新结果到开头
            recent.unshift({
                bookmarkId: bookmarkId,
                ...result,
                timestamp: Date.now()
            });
            
            // 只保留最近20个
            const trimmed = recent.slice(0, 20);
            
            await chrome.storage.local.set({ recent_analysis_results: trimmed });
        } catch (error) {
            console.error('更新最近结果失败:', error);
        }
    }

    /**
     * 添加到分析队列
     */
    addToAnalysisQueue(bookmark) {
        this.analysisQueue.push(bookmark);
        
        // 设置处理定时器
        if (!this.isProcessing) {
            chrome.alarms.create('process_analysis_queue', { delayInMinutes: 0.1 });
        }
    }

    /**
     * 快捷键命令处理
     */
    async handleCommand(command) {
        console.log('快捷键命令:', command);
        
        switch (command) {
            case 'analyze_current_page':
                const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
                await this.analyzeCurrentPage(tab);
                break;
                
            case 'quick_search':
                chrome.action.openPopup();
                break;
        }
    }

    /**
     * 右键菜单处理
     */
    async handleContextMenu(info, tab) {
        console.log('右键菜单点击:', info.menuItemId);
        
        switch (info.menuItemId) {
            case 'analyze-bookmark':
                await this.analyzeCurrentPage(tab);
                break;
                
            case 'quick-bookmark':
                await this.quickBookmark(tab);
                break;
        }
    }

    /**
     * 分析当前页面
     */
    async analyzeCurrentPage(tab) {
        try {
            // 创建书签
            const bookmark = await chrome.bookmarks.create({
                title: tab.title,
                url: tab.url
            });

            // 添加到分析队列
            this.addToAnalysisQueue(bookmark);
            
            // 显示通知
            chrome.notifications.create({
                type: 'basic',
                iconUrl: '../icons/icon48.png',
                title: 'AI分析',
                message: `已收藏"${tab.title}"并加入分析队列`
            });
            
        } catch (error) {
            console.error('分析当前页面失败:', error);
        }
    }

    /**
     * 快速收藏
     */
    async quickBookmark(tab) {
        try {
            await chrome.bookmarks.create({
                title: tab.title,
                url: tab.url
            });

            chrome.notifications.create({
                type: 'basic',
                iconUrl: '../icons/icon48.png',
                title: '收藏成功',
                message: `已收藏"${tab.title}"`
            });
            
        } catch (error) {
            console.error('快速收藏失败:', error);
        }
    }

    /**
     * 定时任务处理
     */
    async handleAlarm(alarm) {
        console.log('定时任务:', alarm.name);
        
        switch (alarm.name) {
            case 'process_analysis_queue':
                await this.processAnalysisQueue();
                break;
        }
    }

    /**
     * 处理分析队列
     */
    async processAnalysisQueue() {
        if (this.isProcessing || this.analysisQueue.length === 0) {
            return;
        }

        this.isProcessing = true;
        
        try {
            // 处理队列中的书签
            const bookmark = this.analysisQueue.shift();
            await this.simulateAnalysis(bookmark);
            
            // 保存结果
            await this.saveAnalysisResult(bookmark.id, {
                category: 'auto',
                description: '自动分析结果',
                tags: ['自动'],
                analyzed_at: new Date().toISOString()
            });
            
        } catch (error) {
            console.error('处理分析队列失败:', error);
        } finally {
            this.isProcessing = false;
            
            // 如果还有待处理项，继续处理
            if (this.analysisQueue.length > 0) {
                chrome.alarms.create('process_analysis_queue', { delayInMinutes: 1 });
            }
        }
    }

    /**
     * 延迟函数
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * 移除分析数据
     */
    async removeAnalysisData(bookmarkId) {
        try {
            const data = await chrome.storage.local.get(['bookmark_analysis']);
            const analysis = data.bookmark_analysis || {};
            
            delete analysis[bookmarkId];
            
            await chrome.storage.local.set({ bookmark_analysis: analysis });
        } catch (error) {
            console.error('移除分析数据失败:', error);
        }
    }
}

// 初始化Service Worker
const serviceWorker = new BookmarkServiceWorker();

console.log('Service Worker已加载');
