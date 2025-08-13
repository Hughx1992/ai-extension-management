/**
 * AI服务管理器
 * 统一管理多个AI服务提供商，提供服务降级和故障转移功能
 */

class AIServiceManager {
    constructor() {
        this.providers = new Map();
        this.currentConfig = null;
        this.costTracker = new CostTracker();
        this.requestQueue = [];
        this.isProcessing = false;
        
        this.init();
    }

    /**
     * 初始化AI服务管理器
     */
    async init() {
        try {
            console.log('🤖 AI服务管理器初始化...');
            
            // 加载配置
            await this.loadConfig();
            
            // 初始化服务提供商
            this.initProviders();
            
            // 启动成本追踪
            this.costTracker.init();
            
            console.log('✅ AI服务管理器初始化完成');
        } catch (error) {
            console.error('❌ AI服务管理器初始化失败:', error);
        }
    }

    /**
     * 加载配置
     */
    async loadConfig() {
        try {
            const data = await chrome.storage.local.get(['ai_config']);
            this.currentConfig = data.ai_config || {
                primary_provider: 'doubao',
                fallback_providers: ['qwen', 'openai'],
                daily_limit: 5.0,
                monthly_limit: 100.0,
                prefer_domestic: true,
                providers: {}
            };
            
            console.log('📋 AI配置已加载:', this.currentConfig);
        } catch (error) {
            console.error('❌ 加载AI配置失败:', error);
            throw error;
        }
    }

    /**
     * 初始化服务提供商
     */
    initProviders() {
        // 注册国内服务商
        this.registerProvider('doubao', new DoubaoProvider());
        this.registerProvider('qwen', new QwenProvider());
        this.registerProvider('baidu', new BaiduProvider());
        this.registerProvider('zhipu', new ZhipuProvider());
        
        // 注册国外服务商
        this.registerProvider('openai', new OpenAIProvider());
        this.registerProvider('claude', new ClaudeProvider());
        this.registerProvider('gemini', new GeminiProvider());
        
        // 注册本地服务商
        this.registerProvider('ollama', new OllamaProvider());
        
        console.log('🔌 已注册', this.providers.size, '个AI服务提供商');
    }

    /**
     * 注册服务提供商
     */
    registerProvider(name, provider) {
        this.providers.set(name, provider);
        console.log(`✅ 已注册AI服务提供商: ${name}`);
    }

    /**
     * 分析书签
     */
    async analyzeBookmark(bookmark) {
        console.log('🔍 开始分析书签:', bookmark.title);
        
        try {
            // 检查成本限制
            if (!this.costTracker.canMakeRequest()) {
                throw new Error('已达到成本限制');
            }
            
            // 构建分析请求
            const analysisRequest = this.buildAnalysisRequest(bookmark);
            
            // 执行分析
            const result = await this.executeAnalysis(analysisRequest);
            
            // 记录成本
            this.costTracker.recordRequest(result.provider, result.cost);
            
            console.log('✅ 书签分析完成:', result);
            return result;
            
        } catch (error) {
            console.error('❌ 书签分析失败:', error);
            throw error;
        }
    }

    /**
     * 构建分析请求
     */
    buildAnalysisRequest(bookmark) {
        return {
            bookmark: bookmark,
            prompt: this.generateAnalysisPrompt(bookmark),
            timestamp: Date.now(),
            priority: 'normal'
        };
    }

    /**
     * 生成分析提示词
     */
    generateAnalysisPrompt(bookmark) {
        return `请分析以下书签并提供结构化信息：

标题: ${bookmark.title}
URL: ${bookmark.url}
文件夹路径: ${bookmark.folderPath || '根目录'}

请提供以下信息（JSON格式）：
{
    "category": "网站类别（如：技术、新闻、购物等）",
    "tags": ["相关标签1", "相关标签2"],
    "description": "简短描述（50字以内）",
    "usefulness": "实用性评分（1-10）",
    "language": "主要语言（zh/en等）",
    "type": "内容类型（article/tool/service等）"
}

请只返回JSON，不要其他内容。`;
    }

    /**
     * 执行分析
     */
    async executeAnalysis(request) {
        const providers = this.getAvailableProviders();
        
        for (const providerName of providers) {
            try {
                console.log(`🔄 尝试使用 ${providerName} 进行分析...`);
                
                const provider = this.providers.get(providerName);
                const config = this.currentConfig.providers[providerName];
                
                if (!config || !config.enabled) {
                    console.log(`⏭️ ${providerName} 未启用，跳过`);
                    continue;
                }
                
                const result = await provider.analyze(request.prompt, config);
                
                return {
                    ...result,
                    provider: providerName,
                    timestamp: Date.now(),
                    bookmark_id: request.bookmark.id
                };
                
            } catch (error) {
                console.warn(`⚠️ ${providerName} 分析失败:`, error.message);
                continue;
            }
        }
        
        throw new Error('所有AI服务提供商都不可用');
    }

    /**
     * 获取可用的服务提供商列表
     */
    getAvailableProviders() {
        const providers = [];
        
        // 优先使用主要提供商
        if (this.currentConfig.primary_provider) {
            providers.push(this.currentConfig.primary_provider);
        }
        
        // 添加备用提供商
        if (this.currentConfig.fallback_providers) {
            providers.push(...this.currentConfig.fallback_providers);
        }
        
        // 如果偏好国内服务，调整顺序
        if (this.currentConfig.prefer_domestic) {
            const domesticProviders = ['doubao', 'qwen', 'baidu', 'zhipu'];
            const foreignProviders = ['openai', 'claude', 'gemini'];
            
            return [
                ...providers.filter(p => domesticProviders.includes(p)),
                ...providers.filter(p => foreignProviders.includes(p)),
                ...providers.filter(p => !domesticProviders.includes(p) && !foreignProviders.includes(p))
            ];
        }
        
        return providers;
    }

    /**
     * 批量分析书签
     */
    async batchAnalyze(bookmarks, options = {}) {
        console.log('📦 开始批量分析', bookmarks.length, '个书签');
        
        const { batchSize = 5, delay = 1000 } = options;
        const results = [];
        
        for (let i = 0; i < bookmarks.length; i += batchSize) {
            const batch = bookmarks.slice(i, i + batchSize);
            
            console.log(`🔄 处理批次 ${Math.floor(i / batchSize) + 1}/${Math.ceil(bookmarks.length / batchSize)}`);
            
            const batchPromises = batch.map(bookmark => 
                this.analyzeBookmark(bookmark).catch(error => ({
                    error: error.message,
                    bookmark_id: bookmark.id
                }))
            );
            
            const batchResults = await Promise.all(batchPromises);
            results.push(...batchResults);
            
            // 延迟以避免API限制
            if (i + batchSize < bookmarks.length) {
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
        
        console.log('✅ 批量分析完成，成功:', results.filter(r => !r.error).length, '失败:', results.filter(r => r.error).length);
        return results;
    }

    /**
     * 获取服务状态
     */
    async getServiceStatus() {
        const status = {};
        
        for (const [name, provider] of this.providers) {
            try {
                const config = this.currentConfig.providers[name];
                if (config && config.enabled) {
                    status[name] = await provider.getStatus(config);
                } else {
                    status[name] = { available: false, reason: 'Not configured' };
                }
            } catch (error) {
                status[name] = { available: false, reason: error.message };
            }
        }
        
        return status;
    }

    /**
     * 更新配置
     */
    async updateConfig(newConfig) {
        this.currentConfig = { ...this.currentConfig, ...newConfig };
        
        await chrome.storage.local.set({
            ai_config: this.currentConfig
        });
        
        console.log('✅ AI配置已更新');
    }
}

/**
 * 成本追踪器
 */
class CostTracker {
    constructor() {
        this.dailyCost = 0;
        this.monthlyCost = 0;
        this.lastResetDate = new Date().toDateString();
        this.requestHistory = [];
    }

    async init() {
        try {
            const data = await chrome.storage.local.get(['cost_tracking']);
            if (data.cost_tracking) {
                Object.assign(this, data.cost_tracking);
            }
            
            this.checkReset();
        } catch (error) {
            console.error('成本追踪器初始化失败:', error);
        }
    }

    canMakeRequest() {
        // 这里应该检查当前成本是否超过限制
        return true; // 简化实现
    }

    recordRequest(provider, cost) {
        this.dailyCost += cost;
        this.monthlyCost += cost;
        
        this.requestHistory.push({
            provider,
            cost,
            timestamp: Date.now()
        });
        
        this.save();
    }

    checkReset() {
        const today = new Date().toDateString();
        if (this.lastResetDate !== today) {
            this.dailyCost = 0;
            this.lastResetDate = today;
        }
    }

    async save() {
        try {
            await chrome.storage.local.set({
                cost_tracking: {
                    dailyCost: this.dailyCost,
                    monthlyCost: this.monthlyCost,
                    lastResetDate: this.lastResetDate,
                    requestHistory: this.requestHistory.slice(-100) // 只保留最近100条记录
                }
            });
        } catch (error) {
            console.error('保存成本追踪数据失败:', error);
        }
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { AIServiceManager, CostTracker };
} else {
    window.AIServiceManager = AIServiceManager;
    window.CostTracker = CostTracker;
}
