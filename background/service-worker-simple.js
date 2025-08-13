/**
 * 简化版Service Worker
 * 用于测试基本功能
 */

console.log('🚀 Service Worker 启动');

// 导入AI服务管理器、分类器和重复检测器
try {
    importScripts('./utils/ai-providers.js');
    importScripts('./utils/ai-service-manager.js');
    importScripts('./utils/bookmark-classifier.js');
    importScripts('./utils/duplicate-detector.js');
    console.log('✅ 所有脚本导入成功');
} catch (error) {
    console.error('❌ 脚本导入失败:', error);
}

// 全局实例
let aiServiceManager = null;
let bookmarkClassifier = null;
let duplicateDetector = null;

// 扩展安装时的处理
chrome.runtime.onInstalled.addListener(async (details) => {
    console.log('📦 扩展已安装:', details);

    // 初始化AI服务管理器
    try {
        aiServiceManager = new AIServiceManager();
        await aiServiceManager.init();
        console.log('✅ AI服务管理器初始化完成');
    } catch (error) {
        console.error('❌ AI服务管理器初始化失败:', error);
    }

    // 初始化书签分类器
    try {
        bookmarkClassifier = new BookmarkClassifier();
        await bookmarkClassifier.init();
        console.log('✅ 书签分类器初始化完成');
    } catch (error) {
        console.error('❌ 书签分类器初始化失败:', error);
    }

    // 初始化重复检测器
    try {
        duplicateDetector = new DuplicateDetector();
        await duplicateDetector.init();
        console.log('✅ 重复检测器初始化完成');
    } catch (error) {
        console.error('❌ 重复检测器初始化失败:', error);
    }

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

// 处理消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('📨 收到消息:', request);
    
    try {
        switch (request.action) {
            case 'get_ai_status':
                sendResponse({
                    success: true,
                    status: 'ready',
                    message: 'AI服务准备就绪'
                });
                break;
                
            case 'test_message':
                sendResponse({
                    success: true,
                    message: 'Service Worker响应正常',
                    timestamp: new Date().toISOString(),
                    data: request.data
                });
                break;

            case 'test_ai_connection':
                testAIConnection(request.provider, request.config)
                    .then(result => sendResponse(result))
                    .catch(error => sendResponse({
                        success: false,
                        error: error.message
                    }));
                return true; // 保持消息通道开放
                break;

            case 'analyze_bookmark':
                analyzeBookmark(request.bookmark)
                    .then(result => sendResponse(result))
                    .catch(error => sendResponse({
                        success: false,
                        error: error.message
                    }));
                return true; // 保持消息通道开放
                break;

            case 'batch_analyze_bookmarks':
                batchAnalyzeBookmarks(request.bookmarks, request.options)
                    .then(result => sendResponse(result))
                    .catch(error => sendResponse({
                        success: false,
                        error: error.message
                    }));
                return true; // 保持消息通道开放
                break;

            case 'classify_bookmark':
                classifyBookmark(request.bookmark, request.analysis)
                    .then(result => sendResponse(result))
                    .catch(error => sendResponse({
                        success: false,
                        error: error.message
                    }));
                return true; // 保持消息通道开放
                break;

            case 'batch_classify_bookmarks':
                batchClassifyBookmarks(request.bookmarks)
                    .then(result => sendResponse(result))
                    .catch(error => sendResponse({
                        success: false,
                        error: error.message
                    }));
                return true; // 保持消息通道开放
                break;

            case 'detect_duplicates':
                detectDuplicateBookmarks(request.bookmarks)
                    .then(result => sendResponse(result))
                    .catch(error => sendResponse({
                        success: false,
                        error: error.message
                    }));
                return true; // 保持消息通道开放
                break;

            case 'remove_duplicates':
                removeDuplicateBookmarks(request.duplicateGroup, request.keepBookmarkId)
                    .then(result => sendResponse(result))
                    .catch(error => sendResponse({
                        success: false,
                        error: error.message
                    }));
                return true; // 保持消息通道开放
                break;
                
            case 'analyze_page':
                // 模拟页面分析
                setTimeout(() => {
                    sendResponse({
                        success: true,
                        analysis: {
                            title: sender.tab?.title || '未知页面',
                            url: sender.tab?.url || '',
                            category: '技术文档',
                            tags: ['编程', '教程'],
                            summary: '这是一个技术相关的页面'
                        }
                    });
                }, 1000);
                return true; // 异步响应
                
            case 'get_bookmarks':
                chrome.bookmarks.getTree((bookmarkTreeNodes) => {
                    let count = 0;
                    
                    function countBookmarks(nodes) {
                        for (const node of nodes) {
                            if (node.url) count++;
                            if (node.children) countBookmarks(node.children);
                        }
                    }
                    
                    countBookmarks(bookmarkTreeNodes);
                    
                    sendResponse({
                        success: true,
                        count: count,
                        bookmarks: bookmarkTreeNodes
                    });
                });
                return true; // 异步响应
                
            default:
                sendResponse({
                    success: false,
                    error: 'Unknown action: ' + request.action
                });
        }
    } catch (error) {
        console.error('❌ 处理消息时出错:', error);
        sendResponse({
            success: false,
            error: error.message
        });
    }
});

// 处理右键菜单点击
chrome.contextMenus.onClicked.addListener((info, tab) => {
    console.log('🖱️ 右键菜单点击:', info.menuItemId);
    
    switch (info.menuItemId) {
        case 'ai-analyze-page':
            // 分析页面并创建书签
            console.log('🤖 AI分析页面:', tab.title);

            try {
                // 先创建书签
                const bookmark = await chrome.bookmarks.create({
                    title: tab.title,
                    url: tab.url
                });

                console.log('📚 书签已创建:', bookmark);

                // 然后进行AI分析
                const analysisResult = await analyzeBookmark(bookmark);

                if (analysisResult.success) {
                    // AI分析成功后，自动进行分类
                    const classificationResult = await classifyBookmark(bookmark, analysisResult.result);

                    let message = `✅ AI分析完成: ${tab.title}\n类别: ${analysisResult.result.category || '未知'}\n标签: ${analysisResult.result.tags ? analysisResult.result.tags.join(', ') : '无'}`;

                    if (classificationResult.success && classificationResult.result.moved) {
                        message += `\n📂 已自动分类到: ${classificationResult.result.category}`;
                    }

                    // 发送成功消息到content script
                    chrome.tabs.sendMessage(tab.id, {
                        action: 'show_analysis_success',
                        title: tab.title,
                        result: analysisResult.result,
                        classification: classificationResult.result,
                        message: message
                    }).catch(() => {
                        console.log('📡 无法发送消息到content script');
                    });
                } else {
                    // 发送失败消息
                    chrome.tabs.sendMessage(tab.id, {
                        action: 'show_analysis_error',
                        error: analysisResult.error
                    }).catch(() => {
                        console.log('📡 无法发送错误消息到content script');
                    });
                }

            } catch (error) {
                console.error('❌ AI分析页面失败:', error);

                chrome.tabs.sendMessage(tab.id, {
                    action: 'show_analysis_error',
                    error: error.message
                }).catch(() => {
                    console.log('📡 无法发送错误消息到content script');
                });
            }
            break;
            
        case 'quick-bookmark':
            // 快速收藏
            console.log('🔖 开始创建书签:', tab.title, tab.url);

            chrome.bookmarks.create({
                title: tab.title,
                url: tab.url
            }).then((bookmark) => {
                console.log('✅ 书签创建成功:', bookmark);

                // 发送消息到content script显示成功提示
                chrome.tabs.sendMessage(tab.id, {
                    action: 'show_bookmark_success',
                    title: tab.title
                }).catch(() => {
                    // 忽略发送失败，不影响书签创建
                    console.log('📡 无法发送消息到content script，但书签已创建');
                });

            }).catch((error) => {
                console.error('❌ 创建书签失败:', error);

                // 发送错误消息到content script
                chrome.tabs.sendMessage(tab.id, {
                    action: 'show_bookmark_error',
                    error: error.message
                }).catch(() => {
                    console.log('📡 无法发送错误消息到content script');
                });
            });
            break;
    }
});

// 处理快捷键命令
chrome.commands.onCommand.addListener((command) => {
    console.log('⌨️ 快捷键命令:', command);
    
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
    
    // 这里可以触发AI分析
    // 暂时只记录日志
});

chrome.bookmarks.onChanged.addListener((id, changeInfo) => {
    console.log('📚 书签已更新:', id, changeInfo);
});

chrome.bookmarks.onRemoved.addListener((id, removeInfo) => {
    console.log('📚 书签已删除:', id, removeInfo);
});

// 定期清理和维护
chrome.alarms.create('maintenance', { periodInMinutes: 60 });

chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'maintenance') {
        console.log('🔧 执行定期维护任务');
        
        // 清理过期数据
        chrome.storage.local.get(null, (data) => {
            console.log('💾 当前存储数据量:', Object.keys(data).length);
        });
    }
});

// 错误处理
self.addEventListener('error', (event) => {
    console.error('❌ Service Worker 错误:', event.error);
});

self.addEventListener('unhandledrejection', (event) => {
    console.error('❌ 未处理的Promise拒绝:', event.reason);
});

/**
 * 分析单个书签
 */
async function analyzeBookmark(bookmark) {
    console.log('🔍 开始分析书签:', bookmark.title);

    try {
        if (!aiServiceManager) {
            throw new Error('AI服务管理器未初始化');
        }

        const result = await aiServiceManager.analyzeBookmark(bookmark);

        // 保存分析结果到存储
        await saveAnalysisResult(bookmark.id, result);

        console.log('✅ 书签分析完成:', result);
        return {
            success: true,
            result: result,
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
 * 批量分析书签
 */
async function batchAnalyzeBookmarks(bookmarks, options = {}) {
    console.log('📦 开始批量分析', bookmarks.length, '个书签');

    try {
        if (!aiServiceManager) {
            throw new Error('AI服务管理器未初始化');
        }

        const results = await aiServiceManager.batchAnalyze(bookmarks, options);

        // 保存所有分析结果
        for (const result of results) {
            if (result.success && !result.error) {
                await saveAnalysisResult(result.bookmark_id, result);
            }
        }

        console.log('✅ 批量分析完成');
        return {
            success: true,
            results: results,
            total: bookmarks.length,
            successful: results.filter(r => !r.error).length,
            failed: results.filter(r => r.error).length
        };

    } catch (error) {
        console.error('❌ 批量分析失败:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * 保存分析结果
 */
async function saveAnalysisResult(bookmarkId, result) {
    try {
        const storageKey = `analysis_${bookmarkId}`;
        const analysisData = {
            ...result,
            analyzed_at: Date.now(),
            bookmark_id: bookmarkId
        };

        await chrome.storage.local.set({
            [storageKey]: analysisData
        });

        // 更新分析统计
        await updateAnalysisStats();

    } catch (error) {
        console.error('保存分析结果失败:', error);
    }
}

/**
 * 更新分析统计
 */
async function updateAnalysisStats() {
    try {
        const data = await chrome.storage.local.get(['analysis_stats']);
        const stats = data.analysis_stats || {
            total_analyzed: 0,
            last_analysis: null,
            categories: {},
            providers_used: {}
        };

        stats.total_analyzed += 1;
        stats.last_analysis = Date.now();

        await chrome.storage.local.set({
            analysis_stats: stats
        });

    } catch (error) {
        console.error('更新分析统计失败:', error);
    }
}

/**
 * 分类单个书签
 */
async function classifyBookmark(bookmark, analysis) {
    console.log('📂 开始分类书签:', bookmark.title);

    try {
        if (!bookmarkClassifier) {
            throw new Error('书签分类器未初始化');
        }

        const result = await bookmarkClassifier.classifyBookmark(bookmark, analysis);

        console.log('✅ 书签分类完成:', result);
        return {
            success: true,
            result: result,
            bookmark_id: bookmark.id
        };

    } catch (error) {
        console.error('❌ 书签分类失败:', error);
        return {
            success: false,
            error: error.message,
            bookmark_id: bookmark.id
        };
    }
}

/**
 * 批量分类书签
 */
async function batchClassifyBookmarks(bookmarks) {
    console.log('📦 开始批量分类', bookmarks.length, '个书签');

    try {
        if (!bookmarkClassifier) {
            throw new Error('书签分类器未初始化');
        }

        // 获取所有书签的AI分析结果
        const analysisResults = await getAllAnalysisResults();

        // 执行批量分类
        const results = await bookmarkClassifier.batchClassify(bookmarks, analysisResults);

        // 更新分类统计
        await updateClassificationStats(results);

        console.log('✅ 批量分类完成');
        return {
            success: true,
            results: results,
            total: bookmarks.length,
            successful: results.filter(r => r.moved).length,
            failed: results.filter(r => !r.moved).length
        };

    } catch (error) {
        console.error('❌ 批量分类失败:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * 获取所有分析结果
 */
async function getAllAnalysisResults() {
    try {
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

/**
 * 更新分类统计
 */
async function updateClassificationStats(results) {
    try {
        const data = await chrome.storage.local.get(['classification_stats']);
        const stats = data.classification_stats || {
            total_classified: 0,
            last_classification: null,
            categories: {}
        };

        // 更新统计
        const successful = results.filter(r => r.moved);
        stats.total_classified += successful.length;
        stats.last_classification = Date.now();

        // 更新各类别统计
        for (const result of successful) {
            if (result.category) {
                stats.categories[result.category] = (stats.categories[result.category] || 0) + 1;
            }
        }

        await chrome.storage.local.set({
            classification_stats: stats
        });

    } catch (error) {
        console.error('更新分类统计失败:', error);
    }
}

/**
 * 检测重复书签
 */
async function detectDuplicateBookmarks(bookmarks) {
    console.log('🔍 开始检测重复书签，总数:', bookmarks.length);

    try {
        if (!duplicateDetector) {
            throw new Error('重复检测器未初始化');
        }

        const duplicateGroups = await duplicateDetector.detectDuplicates(bookmarks);

        // 保存检测结果
        await duplicateDetector.saveDetectionResults();

        // 获取统计信息
        const stats = duplicateDetector.getDetectionStats();

        console.log('✅ 重复检测完成，发现', duplicateGroups.length, '组重复书签');
        return {
            success: true,
            duplicate_groups: duplicateGroups,
            stats: stats
        };

    } catch (error) {
        console.error('❌ 重复检测失败:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * 删除重复书签
 */
async function removeDuplicateBookmarks(duplicateGroup, keepBookmarkId) {
    console.log('🗑️ 开始删除重复书签组:', duplicateGroup.id);

    try {
        if (!duplicateDetector) {
            throw new Error('重复检测器未初始化');
        }

        const results = await duplicateDetector.removeDuplicates(duplicateGroup, keepBookmarkId);

        // 更新重复检测统计
        await updateDuplicateRemovalStats(results);

        console.log('✅ 重复书签删除完成');
        return {
            success: true,
            results: results,
            removed_count: results.filter(r => r.action === 'removed' && r.success).length,
            failed_count: results.filter(r => !r.success).length
        };

    } catch (error) {
        console.error('❌ 删除重复书签失败:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * 更新重复删除统计
 */
async function updateDuplicateRemovalStats(results) {
    try {
        const data = await chrome.storage.local.get(['duplicate_removal_stats']);
        const stats = data.duplicate_removal_stats || {
            total_removed: 0,
            last_removal: null,
            removal_sessions: 0
        };

        const removedCount = results.filter(r => r.action === 'removed' && r.success).length;
        stats.total_removed += removedCount;
        stats.last_removal = Date.now();
        stats.removal_sessions += 1;

        await chrome.storage.local.set({
            duplicate_removal_stats: stats
        });

    } catch (error) {
        console.error('更新重复删除统计失败:', error);
    }
}

/**
 * 测试AI服务连接
 */
async function testAIConnection(provider, config) {
    console.log('🧪 测试AI连接:', provider);

    try {
        const testEndpoints = {
            doubao: `${config.endpoint}/chat/completions`,
            qwen: `${config.endpoint}/services/aigc/text-generation/generation`,
            openai: `${config.endpoint}/chat/completions`
        };

        const endpoint = testEndpoints[provider];
        if (!endpoint) {
            throw new Error(`不支持的AI服务提供商: ${provider}`);
        }

        // 构建测试请求
        const testPayload = {
            model: provider === 'doubao' ? 'ep-20241127140820-8xqzx' :
                   provider === 'qwen' ? 'qwen-turbo' : 'gpt-3.5-turbo',
            messages: [
                {
                    role: 'user',
                    content: '测试连接，请回复"连接成功"'
                }
            ],
            max_tokens: 10
        };

        const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.api_key}`
        };

        // 发送测试请求
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify(testPayload)
        });

        if (response.ok) {
            const data = await response.json();
            console.log('✅ AI连接测试成功:', data);
            return {
                success: true,
                message: '连接测试成功',
                provider: provider
            };
        } else {
            const errorData = await response.text();
            console.error('❌ AI连接测试失败:', response.status, errorData);
            return {
                success: false,
                error: `HTTP ${response.status}: ${errorData}`
            };
        }

    } catch (error) {
        console.error('❌ AI连接测试异常:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

console.log('✅ Service Worker 初始化完成');
