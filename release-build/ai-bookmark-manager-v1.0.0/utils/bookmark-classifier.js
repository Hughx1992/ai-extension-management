/**
 * 书签自动分类管理器
 * 基于AI分析结果实现书签的智能分类
 */

class BookmarkClassifier {
    constructor() {
        this.classificationRules = new Map();
        this.categoryFolders = new Map();
        this.defaultCategories = [
            '技术开发', '新闻资讯', '学习教育', '娱乐休闲', 
            '购物消费', '工具软件', '社交媒体', '设计创意',
            '金融理财', '健康医疗', '旅游出行', '其他'
        ];
        
        this.init();
    }

    /**
     * 初始化分类器
     */
    async init() {
        try {
            console.log('📂 书签分类器初始化...');
            
            // 加载分类规则
            await this.loadClassificationRules();
            
            // 确保默认分类文件夹存在
            await this.ensureDefaultFolders();
            
            console.log('✅ 书签分类器初始化完成');
        } catch (error) {
            console.error('❌ 书签分类器初始化失败:', error);
        }
    }

    /**
     * 加载分类规则
     */
    async loadClassificationRules() {
        try {
            const data = await chrome.storage.local.get(['classification_rules']);
            const rules = data.classification_rules || {};
            
            // 设置默认规则
            const defaultRules = {
                '技术开发': {
                    keywords: ['github', 'stackoverflow', 'developer', 'programming', 'code', 'api', 'documentation'],
                    domains: ['github.com', 'stackoverflow.com', 'developer.mozilla.org', 'docs.microsoft.com'],
                    tags: ['技术', '开发', '编程', '代码', 'API', '文档']
                },
                '新闻资讯': {
                    keywords: ['news', 'article', 'report', '新闻', '资讯', '报道'],
                    domains: ['news.google.com', 'bbc.com', 'cnn.com', 'xinhuanet.com'],
                    tags: ['新闻', '资讯', '报道', '时事']
                },
                '学习教育': {
                    keywords: ['course', 'tutorial', 'education', 'learning', '教程', '学习', '课程'],
                    domains: ['coursera.org', 'edx.org', 'udemy.com', 'khan academy.org'],
                    tags: ['教育', '学习', '课程', '教程']
                },
                '娱乐休闲': {
                    keywords: ['entertainment', 'game', 'movie', 'music', '游戏', '电影', '音乐'],
                    domains: ['youtube.com', 'netflix.com', 'spotify.com', 'steam.com'],
                    tags: ['娱乐', '游戏', '电影', '音乐', '视频']
                },
                '购物消费': {
                    keywords: ['shop', 'buy', 'store', 'mall', '购物', '商城', '店铺'],
                    domains: ['amazon.com', 'taobao.com', 'jd.com', 'tmall.com'],
                    tags: ['购物', '商城', '电商', '消费']
                }
            };
            
            // 合并默认规则和用户自定义规则
            for (const [category, rule] of Object.entries(defaultRules)) {
                this.classificationRules.set(category, {
                    ...rule,
                    ...rules[category]
                });
            }
            
            console.log('📋 分类规则已加载:', this.classificationRules.size, '个类别');
        } catch (error) {
            console.error('加载分类规则失败:', error);
        }
    }

    /**
     * 确保默认分类文件夹存在
     */
    async ensureDefaultFolders() {
        try {
            // 获取书签栏
            const bookmarkBar = await this.getBookmarkBar();
            
            // 创建或获取"AI分类"根文件夹
            let aiFolder = await this.findOrCreateFolder(bookmarkBar.id, 'AI智能分类');
            
            // 为每个默认类别创建文件夹
            for (const category of this.defaultCategories) {
                const folder = await this.findOrCreateFolder(aiFolder.id, category);
                this.categoryFolders.set(category, folder);
            }
            
            console.log('📁 默认分类文件夹已创建');
        } catch (error) {
            console.error('创建默认文件夹失败:', error);
        }
    }

    /**
     * 获取书签栏
     */
    async getBookmarkBar() {
        return new Promise((resolve, reject) => {
            chrome.bookmarks.getTree((tree) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                    return;
                }
                
                // 查找书签栏（通常是第一个子节点）
                const bookmarkBar = tree[0].children.find(node => node.title === '书签栏' || node.id === '1');
                if (bookmarkBar) {
                    resolve(bookmarkBar);
                } else {
                    reject(new Error('找不到书签栏'));
                }
            });
        });
    }

    /**
     * 查找或创建文件夹
     */
    async findOrCreateFolder(parentId, title) {
        return new Promise((resolve, reject) => {
            // 先查找是否已存在
            chrome.bookmarks.getChildren(parentId, (children) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                    return;
                }
                
                const existingFolder = children.find(child => 
                    !child.url && child.title === title
                );
                
                if (existingFolder) {
                    resolve(existingFolder);
                } else {
                    // 创建新文件夹
                    chrome.bookmarks.create({
                        parentId: parentId,
                        title: title
                    }, (folder) => {
                        if (chrome.runtime.lastError) {
                            reject(new Error(chrome.runtime.lastError.message));
                        } else {
                            resolve(folder);
                        }
                    });
                }
            });
        });
    }

    /**
     * 分类单个书签
     */
    async classifyBookmark(bookmark, aiAnalysis) {
        try {
            console.log('🔍 开始分类书签:', bookmark.title);
            
            // 确定最佳分类
            const category = this.determineCategory(bookmark, aiAnalysis);
            
            if (!category) {
                console.log('⚠️ 无法确定分类，跳过');
                return null;
            }
            
            // 获取目标文件夹
            const targetFolder = this.categoryFolders.get(category);
            if (!targetFolder) {
                console.error('❌ 找不到目标文件夹:', category);
                return null;
            }
            
            // 移动书签
            const result = await this.moveBookmark(bookmark.id, targetFolder.id);
            
            console.log('✅ 书签分类完成:', bookmark.title, '->', category);
            return {
                bookmark_id: bookmark.id,
                category: category,
                folder_id: targetFolder.id,
                moved: true
            };
            
        } catch (error) {
            console.error('❌ 书签分类失败:', error);
            return {
                bookmark_id: bookmark.id,
                error: error.message,
                moved: false
            };
        }
    }

    /**
     * 确定书签的最佳分类
     */
    determineCategory(bookmark, aiAnalysis) {
        const scores = new Map();
        
        // 如果有AI分析结果，优先使用
        if (aiAnalysis && aiAnalysis.category) {
            const aiCategory = this.mapAICategory(aiAnalysis.category);
            if (aiCategory) {
                scores.set(aiCategory, 100);
            }
        }
        
        // 基于规则进行评分
        for (const [category, rule] of this.classificationRules) {
            let score = scores.get(category) || 0;
            
            // 检查域名匹配
            if (rule.domains) {
                const domain = this.extractDomain(bookmark.url);
                if (rule.domains.some(d => domain.includes(d))) {
                    score += 50;
                }
            }
            
            // 检查关键词匹配
            if (rule.keywords) {
                const text = (bookmark.title + ' ' + bookmark.url).toLowerCase();
                const matchedKeywords = rule.keywords.filter(keyword => 
                    text.includes(keyword.toLowerCase())
                );
                score += matchedKeywords.length * 10;
            }
            
            // 检查标签匹配
            if (rule.tags && aiAnalysis && aiAnalysis.tags) {
                const matchedTags = rule.tags.filter(tag => 
                    aiAnalysis.tags.some(aiTag => 
                        aiTag.toLowerCase().includes(tag.toLowerCase()) ||
                        tag.toLowerCase().includes(aiTag.toLowerCase())
                    )
                );
                score += matchedTags.length * 20;
            }
            
            if (score > 0) {
                scores.set(category, score);
            }
        }
        
        // 返回得分最高的分类
        if (scores.size === 0) {
            return '其他';
        }
        
        const bestCategory = [...scores.entries()]
            .sort((a, b) => b[1] - a[1])[0][0];
        
        console.log('📊 分类评分结果:', Object.fromEntries(scores), '最佳:', bestCategory);
        return bestCategory;
    }

    /**
     * 映射AI分析的类别到预定义类别
     */
    mapAICategory(aiCategory) {
        const mapping = {
            '技术': '技术开发',
            '开发': '技术开发',
            '编程': '技术开发',
            '新闻': '新闻资讯',
            '资讯': '新闻资讯',
            '教育': '学习教育',
            '学习': '学习教育',
            '娱乐': '娱乐休闲',
            '游戏': '娱乐休闲',
            '购物': '购物消费',
            '电商': '购物消费',
            '工具': '工具软件',
            '软件': '工具软件',
            '社交': '社交媒体',
            '设计': '设计创意',
            '金融': '金融理财',
            '健康': '健康医疗',
            '旅游': '旅游出行'
        };
        
        // 直接匹配
        if (this.defaultCategories.includes(aiCategory)) {
            return aiCategory;
        }
        
        // 模糊匹配
        for (const [key, value] of Object.entries(mapping)) {
            if (aiCategory.includes(key)) {
                return value;
            }
        }
        
        return null;
    }

    /**
     * 提取域名
     */
    extractDomain(url) {
        try {
            const urlObj = new URL(url);
            return urlObj.hostname.replace(/^www\./, '');
        } catch {
            return '';
        }
    }

    /**
     * 移动书签到指定文件夹
     */
    async moveBookmark(bookmarkId, targetFolderId) {
        return new Promise((resolve, reject) => {
            chrome.bookmarks.move(bookmarkId, {
                parentId: targetFolderId
            }, (result) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                } else {
                    resolve(result);
                }
            });
        });
    }

    /**
     * 批量分类书签
     */
    async batchClassify(bookmarks, analysisResults) {
        console.log('📦 开始批量分类', bookmarks.length, '个书签');
        
        const results = [];
        
        for (const bookmark of bookmarks) {
            const analysis = analysisResults.find(a => a.bookmark_id === bookmark.id);
            const result = await this.classifyBookmark(bookmark, analysis);
            
            if (result) {
                results.push(result);
            }
            
            // 短暂延迟，避免API限制
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        console.log('✅ 批量分类完成，成功:', results.filter(r => r.moved).length, '失败:', results.filter(r => !r.moved).length);
        return results;
    }

    /**
     * 获取分类统计
     */
    async getClassificationStats() {
        try {
            const stats = {};
            
            for (const [category, folder] of this.categoryFolders) {
                const children = await this.getFolderChildren(folder.id);
                stats[category] = {
                    count: children.filter(child => child.url).length,
                    folder_id: folder.id
                };
            }
            
            return stats;
        } catch (error) {
            console.error('获取分类统计失败:', error);
            return {};
        }
    }

    /**
     * 获取文件夹子项
     */
    async getFolderChildren(folderId) {
        return new Promise((resolve, reject) => {
            chrome.bookmarks.getChildren(folderId, (children) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                } else {
                    resolve(children);
                }
            });
        });
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = BookmarkClassifier;
} else {
    window.BookmarkClassifier = BookmarkClassifier;
}
