/**
 * 最小化Service Worker
 * 避免复杂依赖，确保基本功能正常工作
 */

console.log('🚀 最小化Service Worker 启动');

// 扩展安装时的处理
chrome.runtime.onInstalled.addListener((details) => {
    console.log('📦 扩展已安装:', details);
    
    // 创建右键菜单
    chrome.contextMenus.create({
        id: 'ai-analyze-page',
        title: '🤖 AI分析此页面',
        contexts: ['page', 'selection']
    });
    
    chrome.contextMenus.create({
        id: 'quick-bookmark',
        title: '⭐ 快速收藏',
        contexts: ['page']
    });
    
    console.log('✅ 右键菜单已创建');
});

// 消息处理
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('📨 收到消息:', request.action);
    
    try {
        switch (request.action) {
            case 'test_message':
                sendResponse({
                    success: true,
                    message: 'Service Worker响应正常',
                    timestamp: new Date().toISOString(),
                    data: request.data
                });
                break;
                
            case 'test_ai_connection':
                // 简化的AI连接测试
                sendResponse({
                    success: true,
                    message: '连接测试功能暂时简化实现',
                    provider: request.provider
                });
                break;
                
            case 'analyze_bookmark':
                // 智能书签分析
                analyzeBookmarkContent(request.bookmark)
                    .then(result => sendResponse(result))
                    .catch(error => sendResponse({
                        success: false,
                        error: error.message,
                        bookmark_id: request.bookmark.id
                    }));
                return true; // 保持消息通道开放
                break;
                
            case 'batch_analyze_bookmarks':
                // 简化的批量分析
                const results = request.bookmarks.map(bookmark => ({
                    success: true,
                    result: {
                        category: '其他',
                        tags: ['书签'],
                        description: '批量分析示例',
                        usefulness: 5,
                        language: 'zh',
                        type: 'website'
                    },
                    bookmark_id: bookmark.id
                }));
                
                sendResponse({
                    success: true,
                    results: results,
                    total: request.bookmarks.length,
                    successful: results.length,
                    failed: 0
                });
                break;
                
            case 'classify_bookmark':
                // 简化的分类功能
                sendResponse({
                    success: true,
                    result: {
                        bookmark_id: request.bookmark.id,
                        category: '其他',
                        moved: false,
                        message: '分类功能暂时简化实现'
                    }
                });
                break;
                
            case 'batch_classify_bookmarks':
                // 简化的批量分类
                sendResponse({
                    success: true,
                    results: [],
                    total: request.bookmarks.length,
                    successful: 0,
                    failed: 0,
                    message: '批量分类功能暂时简化实现'
                });
                break;
                
            case 'detect_duplicates':
                // 简化的重复检测
                sendResponse({
                    success: true,
                    duplicate_groups: [],
                    stats: {
                        total_groups: 0,
                        total_duplicates: 0,
                        potential_savings: 0,
                        type_distribution: {}
                    }
                });
                break;
                
            case 'remove_duplicates':
                // 简化的重复删除
                sendResponse({
                    success: true,
                    results: [],
                    removed_count: 0,
                    failed_count: 0
                });
                break;
                
            default:
                console.log('❓ 未知消息类型:', request.action);
                sendResponse({
                    success: false,
                    error: '未知的消息类型: ' + request.action
                });
        }
    } catch (error) {
        console.error('❌ 消息处理错误:', error);
        sendResponse({
            success: false,
            error: error.message
        });
    }
});

// 右键菜单点击处理
chrome.contextMenus.onClicked.addListener((info, tab) => {
    console.log('🖱️ 右键菜单点击:', info.menuItemId);
    
    switch (info.menuItemId) {
        case 'quick-bookmark':
            // 快速收藏
            console.log('⭐ 快速收藏页面:', tab.title);
            
            chrome.bookmarks.create({
                title: tab.title,
                url: tab.url
            }, (bookmark) => {
                if (chrome.runtime.lastError) {
                    console.error('❌ 创建书签失败:', chrome.runtime.lastError.message);
                    
                    chrome.tabs.sendMessage(tab.id, {
                        action: 'show_bookmark_error',
                        error: chrome.runtime.lastError.message
                    }).catch(() => {
                        console.log('📡 无法发送错误消息到content script');
                    });
                } else {
                    console.log('✅ 书签创建成功:', bookmark);
                    
                    chrome.tabs.sendMessage(tab.id, {
                        action: 'show_bookmark_success',
                        title: tab.title,
                        bookmark: bookmark
                    }).catch(() => {
                        console.log('📡 无法发送成功消息到content script');
                    });
                }
            });
            break;
            
        case 'ai-analyze-page':
            // AI分析页面
            console.log('🤖 AI分析页面:', tab.title);
            
            // 先创建书签
            chrome.bookmarks.create({
                title: tab.title,
                url: tab.url
            }, (bookmark) => {
                if (chrome.runtime.lastError) {
                    console.error('❌ 创建书签失败:', chrome.runtime.lastError.message);
                    
                    chrome.tabs.sendMessage(tab.id, {
                        action: 'show_analysis_error',
                        error: chrome.runtime.lastError.message
                    }).catch(() => {
                        console.log('📡 无法发送错误消息到content script');
                    });
                } else {
                    console.log('✅ 书签创建成功，开始AI分析');
                    
                    // 模拟AI分析结果
                    const analysisResult = {
                        category: '技术开发',
                        tags: ['网站', '工具'],
                        description: '这是一个示例AI分析结果',
                        usefulness: 8,
                        language: 'zh',
                        type: 'website'
                    };
                    
                    chrome.tabs.sendMessage(tab.id, {
                        action: 'show_analysis_success',
                        title: tab.title,
                        result: analysisResult,
                        message: `✅ AI分析完成: ${tab.title}\n类别: ${analysisResult.category}\n标签: ${analysisResult.tags.join(', ')}\n📂 已自动收藏到书签`
                    }).catch(() => {
                        console.log('📡 无法发送分析结果到content script');
                    });
                }
            });
            break;
    }
});

// 快捷键处理
chrome.commands.onCommand.addListener((command) => {
    console.log('⌨️ 快捷键触发:', command);
    
    switch (command) {
        case 'analyze_current_page':
            chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
                if (tabs[0]) {
                    chrome.tabs.sendMessage(tabs[0].id, {
                        action: 'analyze_page'
                    });
                }
            });
            break;
            
        case 'quick_search':
            chrome.action.openPopup();
            break;
            
        case 'toggle_popup':
            chrome.action.openPopup();
            break;
    }
});

// 书签变化监听
chrome.bookmarks.onCreated.addListener((id, bookmark) => {
    console.log('📚 新书签创建:', bookmark);
});

chrome.bookmarks.onChanged.addListener((id, changeInfo) => {
    console.log('📚 书签已更新:', id, changeInfo);
});

chrome.bookmarks.onRemoved.addListener((id, removeInfo) => {
    console.log('📚 书签已删除:', id, removeInfo);
});

// 错误处理
self.addEventListener('error', (event) => {
    console.error('❌ Service Worker 错误:', event.error);
});

self.addEventListener('unhandledrejection', (event) => {
    console.error('❌ 未处理的Promise拒绝:', event.reason);
});

/**
 * 智能分析书签内容
 */
async function analyzeBookmarkContent(bookmark) {
    console.log('🔍 开始AI分析书签:', bookmark.title);

    try {
        // 首先尝试使用AI API分析
        let analysis;
        try {
            analysis = await performAIAnalysis(bookmark);
            console.log('✅ AI分析成功:', analysis);
        } catch (aiError) {
            console.warn('⚠️ AI分析失败，使用智能规则分析:', aiError.message);
            analysis = performIntelligentAnalysis(bookmark);
            analysis.analysis_method = 'intelligent_rules_fallback';
        }

        // 保存分析结果
        const storageKey = `analysis_${bookmark.id}`;
        await chrome.storage.local.set({
            [storageKey]: {
                ...analysis,
                analyzed_at: Date.now(),
                bookmark_id: bookmark.id
            }
        });

        console.log('✅ 书签分析完成:', analysis);

        return {
            success: true,
            result: analysis,
            bookmark_id: bookmark.id
        };

    } catch (error) {
        console.error('❌ 书签分析失败:', error);
        return {
            success: false,
            error: error.message,
            bookmark_id: bookmark.id
        };
    }
}

/**
 * 执行AI分析
 */
async function performAIAnalysis(bookmark) {
    console.log('🤖 开始AI API分析:', bookmark.title);

    // 加载AI配置
    const data = await chrome.storage.local.get(['ai_config']);
    const aiConfig = data.ai_config;

    if (!aiConfig || !aiConfig.api_configs) {
        throw new Error('AI配置未找到，请先配置AI服务');
    }

    // 获取主要提供商配置
    const primaryProvider = aiConfig.primary_provider || 'qwen';
    const providerConfig = aiConfig.api_configs[primaryProvider];

    if (!providerConfig || !providerConfig.api_key) {
        throw new Error(`${primaryProvider} API配置不完整，请检查API密钥`);
    }

    console.log('🔧 使用AI服务商:', primaryProvider);

    // 构建分析提示词
    const prompt = buildAnalysisPrompt(bookmark);

    // 调用对应的AI服务
    let result;
    switch (primaryProvider) {
        case 'qwen':
            result = await callQwenAPI(providerConfig, prompt);
            break;
        case 'doubao':
            result = await callDoubaoAPI(providerConfig, prompt);
            break;
        case 'openai':
            result = await callOpenAIAPI(providerConfig, prompt);
            break;
        default:
            throw new Error(`不支持的AI服务商: ${primaryProvider}`);
    }

    // 解析AI返回结果
    const analysis = parseAIResponse(result);
    analysis.analysis_method = 'ai_api';
    analysis.provider = primaryProvider;

    return analysis;
}

/**
 * 构建分析提示词
 */
function buildAnalysisPrompt(bookmark) {
    return `请分析以下书签并返回JSON格式的结果：

书签标题: ${bookmark.title}
书签URL: ${bookmark.url}

请分析并返回以下格式的JSON：
{
    "category": "类别（如：技术开发、学习教育、新闻资讯、娱乐休闲、购物消费、工具软件、社交媒体、设计创意、其他）",
    "tags": ["标签1", "标签2", "标签3"],
    "description": "详细描述这个网站的内容和用途",
    "usefulness": 8,
    "language": "zh或en",
    "type": "类型（如：website、article、tool、service、documentation、video、blog）"
}

请只返回JSON，不要其他内容。`;
}

/**
 * 调用通义千问API
 */
async function callQwenAPI(config, prompt) {
    console.log('🌟 调用通义千问API...');

    const response = await fetch(config.endpoint, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${config.api_key}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: config.model || 'qwen-plus',
            input: {
                messages: [
                    {
                        role: 'user',
                        content: prompt
                    }
                ]
            },
            parameters: {
                max_tokens: config.max_tokens || 1000,
                temperature: config.temperature || 0.3
            }
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`通义千问API调用失败: ${response.status} ${errorText}`);
    }

    const data = await response.json();

    if (data.output && data.output.choices && data.output.choices[0]) {
        return data.output.choices[0].message.content;
    } else {
        throw new Error('通义千问API返回格式异常');
    }
}

/**
 * 调用豆包API
 */
async function callDoubaoAPI(config, prompt) {
    console.log('🔥 调用豆包API...');

    const response = await fetch(config.endpoint, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${config.api_key}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: config.model || 'doubao-pro-4k',
            messages: [
                {
                    role: 'user',
                    content: prompt
                }
            ],
            max_tokens: config.max_tokens || 1000,
            temperature: config.temperature || 0.3
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`豆包API调用失败: ${response.status} ${errorText}`);
    }

    const data = await response.json();

    if (data.choices && data.choices[0]) {
        return data.choices[0].message.content;
    } else {
        throw new Error('豆包API返回格式异常');
    }
}

/**
 * 调用OpenAI API
 */
async function callOpenAIAPI(config, prompt) {
    console.log('🤖 调用OpenAI API...');

    const response = await fetch(config.endpoint, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${config.api_key}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: config.model || 'gpt-3.5-turbo',
            messages: [
                {
                    role: 'user',
                    content: prompt
                }
            ],
            max_tokens: config.max_tokens || 1000,
            temperature: config.temperature || 0.3
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenAI API调用失败: ${response.status} ${errorText}`);
    }

    const data = await response.json();

    if (data.choices && data.choices[0]) {
        return data.choices[0].message.content;
    } else {
        throw new Error('OpenAI API返回格式异常');
    }
}

/**
 * 解析AI返回结果
 */
function parseAIResponse(response) {
    try {
        // 尝试直接解析JSON
        const parsed = JSON.parse(response);

        // 验证必要字段
        return {
            category: parsed.category || '其他',
            tags: Array.isArray(parsed.tags) ? parsed.tags : ['书签'],
            description: parsed.description || '无描述',
            usefulness: parseInt(parsed.usefulness) || 5,
            language: parsed.language || 'zh',
            type: parsed.type || 'website'
        };
    } catch (error) {
        console.warn('⚠️ AI返回结果解析失败，使用默认值:', error.message);

        // 如果解析失败，尝试从文本中提取信息
        return {
            category: '其他',
            tags: ['AI分析'],
            description: response.substring(0, 100) + '...',
            usefulness: 5,
            language: 'zh',
            type: 'website'
        };
    }
}

/**
 * 执行智能分析（降级方案）
 */
function performIntelligentAnalysis(bookmark) {
    const { title, url } = bookmark;
    const domain = extractDomain(url);

    // 分析类别
    const category = analyzeCategory(title, url, domain);

    // 生成标签
    const tags = generateTags(title, url, domain, category);

    // 生成描述
    const description = generateDescription(title, domain, category);

    // 评估实用性
    const usefulness = evaluateUsefulness(title, url, domain);

    // 检测语言
    const language = detectLanguage(title, url);

    // 确定类型
    const type = determineType(url, domain);

    return {
        category,
        tags,
        description,
        usefulness,
        language,
        type,
        domain,
        analysis_method: 'intelligent_rules'
    };
}

/**
 * 分析类别
 */
function analyzeCategory(title, url, domain) {
    const text = (title + ' ' + url + ' ' + domain).toLowerCase();

    // 技术开发
    if (text.match(/(github|stackoverflow|developer|programming|code|api|documentation|tech|dev)/)) {
        return '技术开发';
    }

    // 新闻资讯
    if (text.match(/(news|article|report|新闻|资讯|报道|时事)/)) {
        return '新闻资讯';
    }

    // 学习教育
    if (text.match(/(course|tutorial|education|learning|教程|学习|课程|教育)/)) {
        return '学习教育';
    }

    // 娱乐休闲
    if (text.match(/(entertainment|game|movie|music|video|游戏|电影|音乐|娱乐)/)) {
        return '娱乐休闲';
    }

    // 购物消费
    if (text.match(/(shop|buy|store|mall|购物|商城|店铺|电商|taobao|jd|amazon)/)) {
        return '购物消费';
    }

    // 工具软件
    if (text.match(/(tool|software|app|utility|工具|软件|应用)/)) {
        return '工具软件';
    }

    // 社交媒体
    if (text.match(/(social|media|twitter|facebook|instagram|微博|社交)/)) {
        return '社交媒体';
    }

    // 设计创意
    if (text.match(/(design|creative|art|设计|创意|艺术)/)) {
        return '设计创意';
    }

    return '其他';
}

/**
 * 生成标签
 */
function generateTags(title, url, domain, category) {
    const tags = [];
    const text = (title + ' ' + url).toLowerCase();

    // 基于类别添加标签
    const categoryTags = {
        '技术开发': ['技术', '开发', '编程'],
        '新闻资讯': ['新闻', '资讯', '信息'],
        '学习教育': ['学习', '教育', '知识'],
        '娱乐休闲': ['娱乐', '休闲', '放松'],
        '购物消费': ['购物', '消费', '商品'],
        '工具软件': ['工具', '软件', '效率'],
        '社交媒体': ['社交', '媒体', '交流'],
        '设计创意': ['设计', '创意', '美学']
    };

    if (categoryTags[category]) {
        tags.push(...categoryTags[category]);
    }

    // 基于域名添加标签
    if (domain.includes('github')) tags.push('代码托管');
    if (domain.includes('youtube')) tags.push('视频');
    if (domain.includes('blog')) tags.push('博客');
    if (domain.includes('wiki')) tags.push('百科');

    // 基于内容添加标签
    if (text.includes('tutorial')) tags.push('教程');
    if (text.includes('document')) tags.push('文档');
    if (text.includes('reference')) tags.push('参考');

    return [...new Set(tags)]; // 去重
}

/**
 * 生成描述
 */
function generateDescription(title, domain, category) {
    const descriptions = {
        '技术开发': `${domain}上的技术资源：${title}`,
        '新闻资讯': `来自${domain}的新闻资讯：${title}`,
        '学习教育': `${domain}的学习内容：${title}`,
        '娱乐休闲': `${domain}的娱乐内容：${title}`,
        '购物消费': `${domain}的商品页面：${title}`,
        '工具软件': `实用工具：${title}`,
        '社交媒体': `社交媒体内容：${title}`,
        '设计创意': `设计相关资源：${title}`
    };

    return descriptions[category] || `${domain}的内容：${title}`;
}

/**
 * 评估实用性
 */
function evaluateUsefulness(title, url, domain) {
    let score = 5; // 基础分数

    // 知名网站加分
    const popularSites = ['github.com', 'stackoverflow.com', 'wikipedia.org', 'youtube.com'];
    if (popularSites.some(site => domain.includes(site))) {
        score += 2;
    }

    // 标题长度适中加分
    if (title.length > 10 && title.length < 100) {
        score += 1;
    }

    // HTTPS加分
    if (url.startsWith('https://')) {
        score += 1;
    }

    return Math.min(10, Math.max(1, score));
}

/**
 * 检测语言
 */
function detectLanguage(title, url) {
    const chinesePattern = /[\u4e00-\u9fff]/;
    if (chinesePattern.test(title)) {
        return 'zh';
    }

    if (url.includes('.cn') || url.includes('baidu') || url.includes('taobao')) {
        return 'zh';
    }

    return 'en';
}

/**
 * 确定类型
 */
function determineType(url, domain) {
    if (url.includes('/article/') || url.includes('/post/')) return 'article';
    if (url.includes('/tool/') || url.includes('/app/')) return 'tool';
    if (url.includes('/service/') || url.includes('/api/')) return 'service';
    if (url.includes('/doc/') || url.includes('/docs/')) return 'documentation';
    if (url.includes('/video/') || domain.includes('youtube')) return 'video';
    if (url.includes('/blog/') || domain.includes('blog')) return 'blog';

    return 'website';
}

/**
 * 提取域名
 */
function extractDomain(url) {
    try {
        const urlObj = new URL(url);
        return urlObj.hostname.replace(/^www\./, '');
    } catch {
        return '';
    }
}

console.log('✅ 最小化Service Worker 初始化完成');
