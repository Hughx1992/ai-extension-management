/**
 * 书签搜索引擎
 * 提供智能搜索、模糊匹配、拼音搜索等功能
 */

class BookmarkSearchEngine {
    constructor() {
        this.bookmarks = [];
        this.searchIndex = new Map();
        this.searchHistory = [];
        this.maxHistorySize = 20;
        
        // 拼音映射表（简化版）
        this.pinyinMap = this.initPinyinMap();
        
        this.init();
    }

    /**
     * 初始化搜索引擎
     */
    async init() {
        try {
            // 加载书签数据
            await this.loadBookmarks();
            
            // 构建搜索索引
            this.buildSearchIndex();
            
            // 加载搜索历史
            await this.loadSearchHistory();
            
            console.log('🔍 搜索引擎初始化完成');
        } catch (error) {
            console.error('❌ 搜索引擎初始化失败:', error);
        }
    }

    /**
     * 加载所有书签
     */
    async loadBookmarks() {
        return new Promise((resolve) => {
            chrome.bookmarks.getTree((bookmarkTreeNodes) => {
                this.bookmarks = [];
                
                const extractBookmarks = (nodes, parentPath = '') => {
                    for (const node of nodes) {
                        if (node.url) {
                            // 提取书签信息
                            const bookmark = {
                                id: node.id,
                                title: node.title,
                                url: node.url,
                                dateAdded: node.dateAdded,
                                parentId: node.parentId,
                                path: parentPath,
                                // 从URL提取域名
                                domain: this.extractDomain(node.url),
                                // 生成搜索关键词
                                keywords: this.generateKeywords(node.title, node.url)
                            };
                            
                            this.bookmarks.push(bookmark);
                        }
                        
                        if (node.children) {
                            const currentPath = parentPath ? `${parentPath}/${node.title}` : node.title;
                            extractBookmarks(node.children, currentPath);
                        }
                    }
                };
                
                extractBookmarks(bookmarkTreeNodes);
                resolve();
            });
        });
    }

    /**
     * 构建搜索索引
     */
    buildSearchIndex() {
        this.searchIndex.clear();
        
        this.bookmarks.forEach((bookmark, index) => {
            // 为每个书签的各个字段建立索引
            const indexFields = [
                bookmark.title,
                bookmark.url,
                bookmark.domain,
                bookmark.path,
                ...bookmark.keywords
            ];
            
            indexFields.forEach(field => {
                if (!field) return;
                
                const words = this.tokenize(field.toLowerCase());
                words.forEach(word => {
                    if (!this.searchIndex.has(word)) {
                        this.searchIndex.set(word, new Set());
                    }
                    this.searchIndex.get(word).add(index);
                });
            });
        });
        
        console.log('📚 搜索索引构建完成，共索引', this.bookmarks.length, '个书签');
    }

    /**
     * 执行搜索
     */
    search(query, options = {}) {
        if (!query || query.trim().length === 0) {
            return {
                results: [],
                total: 0,
                query: query,
                searchTime: 0
            };
        }

        const startTime = performance.now();
        
        // 标准化查询
        const normalizedQuery = query.toLowerCase().trim();
        
        // 获取搜索结果
        let results = this.performSearch(normalizedQuery, options);
        
        // 排序结果
        results = this.rankResults(results, normalizedQuery);
        
        // 应用分页
        const { page = 1, pageSize = 50 } = options;
        const startIndex = (page - 1) * pageSize;
        const paginatedResults = results.slice(startIndex, startIndex + pageSize);
        
        const searchTime = performance.now() - startTime;
        
        // 记录搜索历史
        this.addToSearchHistory(query);
        
        return {
            results: paginatedResults,
            total: results.length,
            query: query,
            searchTime: Math.round(searchTime * 100) / 100,
            page: page,
            pageSize: pageSize
        };
    }

    /**
     * 执行实际搜索
     */
    performSearch(query, options) {
        const matchedIndices = new Set();
        
        // 分词搜索
        const queryWords = this.tokenize(query);
        
        queryWords.forEach(word => {
            // 精确匹配
            if (this.searchIndex.has(word)) {
                this.searchIndex.get(word).forEach(index => {
                    matchedIndices.add(index);
                });
            }
            
            // 前缀匹配
            for (const [indexWord, indices] of this.searchIndex.entries()) {
                if (indexWord.startsWith(word) && indexWord !== word) {
                    indices.forEach(index => {
                        matchedIndices.add(index);
                    });
                }
            }
            
            // 拼音匹配
            const pinyinMatches = this.searchByPinyin(word);
            pinyinMatches.forEach(index => {
                matchedIndices.add(index);
            });
        });
        
        // 模糊匹配（编辑距离）
        if (matchedIndices.size === 0 && query.length > 2) {
            const fuzzyMatches = this.fuzzySearch(query);
            fuzzyMatches.forEach(index => {
                matchedIndices.add(index);
            });
        }
        
        // 转换为书签对象并添加匹配信息
        const results = Array.from(matchedIndices).map(index => {
            const bookmark = this.bookmarks[index];
            return {
                ...bookmark,
                matchScore: this.calculateMatchScore(bookmark, query),
                matchedFields: this.getMatchedFields(bookmark, query)
            };
        });
        
        // 应用筛选
        return this.applyFilters(results, options);
    }

    /**
     * 计算匹配分数
     */
    calculateMatchScore(bookmark, query) {
        let score = 0;
        const queryLower = query.toLowerCase();
        
        // 标题匹配权重最高
        if (bookmark.title.toLowerCase().includes(queryLower)) {
            score += 100;
            // 完全匹配额外加分
            if (bookmark.title.toLowerCase() === queryLower) {
                score += 50;
            }
            // 开头匹配加分
            if (bookmark.title.toLowerCase().startsWith(queryLower)) {
                score += 30;
            }
        }
        
        // URL匹配
        if (bookmark.url.toLowerCase().includes(queryLower)) {
            score += 50;
        }
        
        // 域名匹配
        if (bookmark.domain.toLowerCase().includes(queryLower)) {
            score += 40;
        }
        
        // 路径匹配
        if (bookmark.path.toLowerCase().includes(queryLower)) {
            score += 30;
        }
        
        // 关键词匹配
        bookmark.keywords.forEach(keyword => {
            if (keyword.toLowerCase().includes(queryLower)) {
                score += 20;
            }
        });
        
        // 新书签加分
        const daysSinceAdded = (Date.now() - bookmark.dateAdded) / (1000 * 60 * 60 * 24);
        if (daysSinceAdded < 7) {
            score += 10;
        }
        
        return score;
    }

    /**
     * 获取匹配的字段
     */
    getMatchedFields(bookmark, query) {
        const matchedFields = [];
        const queryLower = query.toLowerCase();
        
        if (bookmark.title.toLowerCase().includes(queryLower)) {
            matchedFields.push('title');
        }
        if (bookmark.url.toLowerCase().includes(queryLower)) {
            matchedFields.push('url');
        }
        if (bookmark.domain.toLowerCase().includes(queryLower)) {
            matchedFields.push('domain');
        }
        if (bookmark.path.toLowerCase().includes(queryLower)) {
            matchedFields.push('path');
        }
        
        return matchedFields;
    }

    /**
     * 结果排序
     */
    rankResults(results, query) {
        return results.sort((a, b) => {
            // 首先按匹配分数排序
            if (b.matchScore !== a.matchScore) {
                return b.matchScore - a.matchScore;
            }
            
            // 然后按添加时间排序（新的在前）
            return b.dateAdded - a.dateAdded;
        });
    }

    /**
     * 应用筛选条件
     */
    applyFilters(results, options) {
        let filteredResults = results;
        
        // 按域名筛选
        if (options.domain) {
            filteredResults = filteredResults.filter(bookmark => 
                bookmark.domain.includes(options.domain)
            );
        }
        
        // 按时间范围筛选
        if (options.dateRange) {
            const { start, end } = options.dateRange;
            filteredResults = filteredResults.filter(bookmark => 
                bookmark.dateAdded >= start && bookmark.dateAdded <= end
            );
        }
        
        // 按路径筛选
        if (options.folder) {
            filteredResults = filteredResults.filter(bookmark => 
                bookmark.path.includes(options.folder)
            );
        }
        
        return filteredResults;
    }

    /**
     * 分词
     */
    tokenize(text) {
        // 简单的分词实现
        return text
            .toLowerCase()
            .replace(/[^\w\u4e00-\u9fff]/g, ' ')
            .split(/\s+/)
            .filter(word => word.length > 0);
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
     * 生成关键词
     */
    generateKeywords(title, url) {
        const keywords = new Set();
        
        // 从标题提取
        const titleWords = this.tokenize(title);
        titleWords.forEach(word => keywords.add(word));
        
        // 从URL提取
        try {
            const urlObj = new URL(url);
            const pathWords = this.tokenize(urlObj.pathname);
            pathWords.forEach(word => keywords.add(word));
        } catch {
            // URL解析失败，忽略
        }
        
        return Array.from(keywords);
    }

    /**
     * 拼音搜索（简化实现）
     */
    searchByPinyin(query) {
        // 这里是简化实现，实际项目中可以使用专门的拼音库
        const matches = new Set();
        
        // 遍历所有书签，检查拼音匹配
        this.bookmarks.forEach((bookmark, index) => {
            const titlePinyin = this.toPinyin(bookmark.title);
            if (titlePinyin.includes(query)) {
                matches.add(index);
            }
        });
        
        return matches;
    }

    /**
     * 模糊搜索
     */
    fuzzySearch(query) {
        const matches = new Set();
        const threshold = Math.max(1, Math.floor(query.length * 0.3));
        
        this.bookmarks.forEach((bookmark, index) => {
            const distance = this.editDistance(query, bookmark.title.toLowerCase());
            if (distance <= threshold) {
                matches.add(index);
            }
        });
        
        return matches;
    }

    /**
     * 计算编辑距离
     */
    editDistance(str1, str2) {
        const matrix = [];
        
        for (let i = 0; i <= str2.length; i++) {
            matrix[i] = [i];
        }
        
        for (let j = 0; j <= str1.length; j++) {
            matrix[0][j] = j;
        }
        
        for (let i = 1; i <= str2.length; i++) {
            for (let j = 1; j <= str1.length; j++) {
                if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j - 1] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j] + 1
                    );
                }
            }
        }
        
        return matrix[str2.length][str1.length];
    }

    /**
     * 简化的拼音转换
     */
    toPinyin(text) {
        // 这里是简化实现，实际项目中建议使用专门的拼音库
        let result = '';
        for (const char of text) {
            result += this.pinyinMap.get(char) || char;
        }
        return result.toLowerCase();
    }

    /**
     * 初始化拼音映射表（简化版）
     */
    initPinyinMap() {
        const map = new Map();
        
        // 这里只是示例，实际应该包含完整的汉字拼音映射
        const pinyinData = {
            '书': 'shu', '签': 'qian', '管': 'guan', '理': 'li',
            '搜': 'sou', '索': 'suo', '分': 'fen', '类': 'lei',
            '标': 'biao', '题': 'ti', '网': 'wang', '站': 'zhan'
        };
        
        Object.entries(pinyinData).forEach(([char, pinyin]) => {
            map.set(char, pinyin);
        });
        
        return map;
    }

    /**
     * 加载搜索历史
     */
    async loadSearchHistory() {
        try {
            const data = await chrome.storage.local.get(['search_history']);
            this.searchHistory = data.search_history || [];
        } catch (error) {
            console.error('加载搜索历史失败:', error);
            this.searchHistory = [];
        }
    }

    /**
     * 添加到搜索历史
     */
    async addToSearchHistory(query) {
        if (!query || query.trim().length === 0) return;
        
        const trimmedQuery = query.trim();
        
        // 移除重复项
        this.searchHistory = this.searchHistory.filter(item => item.query !== trimmedQuery);
        
        // 添加到开头
        this.searchHistory.unshift({
            query: trimmedQuery,
            timestamp: Date.now(),
            count: 1
        });
        
        // 限制历史记录数量
        if (this.searchHistory.length > this.maxHistorySize) {
            this.searchHistory = this.searchHistory.slice(0, this.maxHistorySize);
        }
        
        // 保存到存储
        try {
            await chrome.storage.local.set({
                search_history: this.searchHistory
            });
        } catch (error) {
            console.error('保存搜索历史失败:', error);
        }
    }

    /**
     * 获取搜索建议
     */
    getSearchSuggestions(query, limit = 5) {
        if (!query || query.trim().length === 0) {
            return this.searchHistory.slice(0, limit).map(item => item.query);
        }
        
        const queryLower = query.toLowerCase();
        const suggestions = [];
        
        // 从搜索历史中匹配
        this.searchHistory.forEach(item => {
            if (item.query.toLowerCase().includes(queryLower)) {
                suggestions.push(item.query);
            }
        });
        
        // 从书签标题中提取建议
        this.bookmarks.forEach(bookmark => {
            if (bookmark.title.toLowerCase().includes(queryLower)) {
                const words = this.tokenize(bookmark.title);
                words.forEach(word => {
                    if (word.includes(queryLower) && !suggestions.includes(word)) {
                        suggestions.push(word);
                    }
                });
            }
        });
        
        return suggestions.slice(0, limit);
    }

    /**
     * 清空搜索历史
     */
    async clearSearchHistory() {
        this.searchHistory = [];
        try {
            await chrome.storage.local.remove(['search_history']);
        } catch (error) {
            console.error('清空搜索历史失败:', error);
        }
    }

    /**
     * 刷新书签数据
     */
    async refresh() {
        await this.loadBookmarks();
        this.buildSearchIndex();
        console.log('🔄 搜索引擎数据已刷新');
    }
}

// 导出搜索引擎类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = BookmarkSearchEngine;
} else {
    window.BookmarkSearchEngine = BookmarkSearchEngine;
}
