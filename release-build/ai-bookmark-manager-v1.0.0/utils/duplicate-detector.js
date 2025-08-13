/**
 * 重复书签检测器
 * 检测和处理重复的书签，支持多种相似度算法
 */

class DuplicateDetector {
    constructor() {
        this.duplicateGroups = [];
        this.similarityThreshold = 0.8; // 相似度阈值
        this.urlSimilarityThreshold = 0.9; // URL相似度阈值
        
        this.init();
    }

    /**
     * 初始化检测器
     */
    async init() {
        try {
            console.log('🔍 重复书签检测器初始化...');
            
            // 加载检测配置
            await this.loadDetectionConfig();
            
            console.log('✅ 重复书签检测器初始化完成');
        } catch (error) {
            console.error('❌ 重复书签检测器初始化失败:', error);
        }
    }

    /**
     * 加载检测配置
     */
    async loadDetectionConfig() {
        try {
            const data = await chrome.storage.local.get(['duplicate_detection_config']);
            const config = data.duplicate_detection_config || {};
            
            this.similarityThreshold = config.similarity_threshold || 0.8;
            this.urlSimilarityThreshold = config.url_similarity_threshold || 0.9;
            
            console.log('📋 检测配置已加载:', {
                similarityThreshold: this.similarityThreshold,
                urlSimilarityThreshold: this.urlSimilarityThreshold
            });
        } catch (error) {
            console.error('加载检测配置失败:', error);
        }
    }

    /**
     * 检测重复书签
     */
    async detectDuplicates(bookmarks) {
        console.log('🔍 开始检测重复书签，总数:', bookmarks.length);
        
        this.duplicateGroups = [];
        const processed = new Set();
        
        for (let i = 0; i < bookmarks.length; i++) {
            if (processed.has(i)) continue;
            
            const bookmark1 = bookmarks[i];
            const duplicates = [bookmark1];
            
            for (let j = i + 1; j < bookmarks.length; j++) {
                if (processed.has(j)) continue;
                
                const bookmark2 = bookmarks[j];
                
                if (this.isDuplicate(bookmark1, bookmark2)) {
                    duplicates.push(bookmark2);
                    processed.add(j);
                }
            }
            
            if (duplicates.length > 1) {
                this.duplicateGroups.push({
                    id: `group_${Date.now()}_${i}`,
                    bookmarks: duplicates,
                    similarity_type: this.getDuplicateType(duplicates[0], duplicates[1]),
                    created_at: Date.now()
                });
            }
            
            processed.add(i);
        }
        
        console.log('✅ 重复检测完成，发现', this.duplicateGroups.length, '组重复书签');
        return this.duplicateGroups;
    }

    /**
     * 判断两个书签是否重复
     */
    isDuplicate(bookmark1, bookmark2) {
        // 1. 完全相同的URL
        if (bookmark1.url === bookmark2.url) {
            return true;
        }
        
        // 2. URL相似度检测
        const urlSimilarity = this.calculateUrlSimilarity(bookmark1.url, bookmark2.url);
        if (urlSimilarity >= this.urlSimilarityThreshold) {
            return true;
        }
        
        // 3. 标题相似度检测
        const titleSimilarity = this.calculateTextSimilarity(bookmark1.title, bookmark2.title);
        if (titleSimilarity >= this.similarityThreshold) {
            // 如果标题很相似，再检查域名是否相同
            const domain1 = this.extractDomain(bookmark1.url);
            const domain2 = this.extractDomain(bookmark2.url);
            if (domain1 === domain2) {
                return true;
            }
        }
        
        // 4. 综合相似度检测
        const combinedSimilarity = (urlSimilarity * 0.6 + titleSimilarity * 0.4);
        return combinedSimilarity >= this.similarityThreshold;
    }

    /**
     * 计算URL相似度
     */
    calculateUrlSimilarity(url1, url2) {
        try {
            const parsed1 = new URL(url1);
            const parsed2 = new URL(url2);
            
            // 域名必须相同或相似
            const domainSimilarity = this.calculateTextSimilarity(parsed1.hostname, parsed2.hostname);
            if (domainSimilarity < 0.8) {
                return 0;
            }
            
            // 路径相似度
            const pathSimilarity = this.calculateTextSimilarity(parsed1.pathname, parsed2.pathname);
            
            // 查询参数相似度
            const params1 = new URLSearchParams(parsed1.search);
            const params2 = new URLSearchParams(parsed2.search);
            const paramSimilarity = this.calculateParamSimilarity(params1, params2);
            
            // 综合计算
            return (domainSimilarity * 0.4 + pathSimilarity * 0.4 + paramSimilarity * 0.2);
            
        } catch (error) {
            // URL解析失败，使用字符串相似度
            return this.calculateTextSimilarity(url1, url2);
        }
    }

    /**
     * 计算查询参数相似度
     */
    calculateParamSimilarity(params1, params2) {
        const keys1 = Array.from(params1.keys());
        const keys2 = Array.from(params2.keys());
        
        if (keys1.length === 0 && keys2.length === 0) {
            return 1.0;
        }
        
        if (keys1.length === 0 || keys2.length === 0) {
            return 0.5;
        }
        
        const commonKeys = keys1.filter(key => keys2.includes(key));
        const keysSimilarity = commonKeys.length / Math.max(keys1.length, keys2.length);
        
        // 检查共同参数的值相似度
        let valueSimilarity = 0;
        if (commonKeys.length > 0) {
            const valuesSim = commonKeys.map(key => 
                this.calculateTextSimilarity(params1.get(key) || '', params2.get(key) || '')
            );
            valueSimilarity = valuesSim.reduce((a, b) => a + b, 0) / valuesSim.length;
        }
        
        return (keysSimilarity * 0.6 + valueSimilarity * 0.4);
    }

    /**
     * 计算文本相似度（使用Jaccard相似度）
     */
    calculateTextSimilarity(text1, text2) {
        if (!text1 || !text2) return 0;
        
        // 转换为小写并分词
        const words1 = new Set(text1.toLowerCase().split(/\W+/).filter(w => w.length > 0));
        const words2 = new Set(text2.toLowerCase().split(/\W+/).filter(w => w.length > 0));
        
        // 计算交集和并集
        const intersection = new Set([...words1].filter(w => words2.has(w)));
        const union = new Set([...words1, ...words2]);
        
        if (union.size === 0) return 0;
        
        return intersection.size / union.size;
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
     * 获取重复类型
     */
    getDuplicateType(bookmark1, bookmark2) {
        if (bookmark1.url === bookmark2.url) {
            return 'exact_url';
        }
        
        const urlSimilarity = this.calculateUrlSimilarity(bookmark1.url, bookmark2.url);
        const titleSimilarity = this.calculateTextSimilarity(bookmark1.title, bookmark2.title);
        
        if (urlSimilarity >= this.urlSimilarityThreshold) {
            return 'similar_url';
        }
        
        if (titleSimilarity >= this.similarityThreshold) {
            return 'similar_title';
        }
        
        return 'combined_similarity';
    }

    /**
     * 获取推荐的保留书签
     */
    getRecommendedKeep(duplicateGroup) {
        const bookmarks = duplicateGroup.bookmarks;
        
        // 评分标准：
        // 1. 标题长度（更详细的标题得分更高）
        // 2. 添加时间（更新的得分更高）
        // 3. 文件夹路径（有组织的得分更高）
        
        const scored = bookmarks.map(bookmark => {
            let score = 0;
            
            // 标题长度评分
            score += Math.min(bookmark.title.length / 10, 10);
            
            // 时间评分（更新的得分更高）
            const daysSinceAdded = (Date.now() - bookmark.dateAdded) / (1000 * 60 * 60 * 24);
            score += Math.max(0, 10 - daysSinceAdded / 30); // 30天内的书签得分更高
            
            // 文件夹路径评分
            if (bookmark.folderPath && bookmark.folderPath !== '书签栏') {
                score += 5;
            }
            
            return {
                bookmark,
                score
            };
        });
        
        // 返回得分最高的书签
        scored.sort((a, b) => b.score - a.score);
        return scored[0].bookmark;
    }

    /**
     * 删除重复书签
     */
    async removeDuplicates(duplicateGroup, keepBookmarkId) {
        console.log('🗑️ 删除重复书签组:', duplicateGroup.id);
        
        const results = [];
        
        for (const bookmark of duplicateGroup.bookmarks) {
            if (bookmark.id === keepBookmarkId) {
                results.push({
                    bookmark_id: bookmark.id,
                    action: 'kept',
                    success: true
                });
                continue;
            }
            
            try {
                await this.removeBookmark(bookmark.id);
                results.push({
                    bookmark_id: bookmark.id,
                    action: 'removed',
                    success: true
                });
                console.log('✅ 已删除重复书签:', bookmark.title);
            } catch (error) {
                results.push({
                    bookmark_id: bookmark.id,
                    action: 'remove_failed',
                    success: false,
                    error: error.message
                });
                console.error('❌ 删除书签失败:', error);
            }
        }
        
        return results;
    }

    /**
     * 删除单个书签
     */
    async removeBookmark(bookmarkId) {
        return new Promise((resolve, reject) => {
            chrome.bookmarks.remove(bookmarkId, () => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                } else {
                    resolve();
                }
            });
        });
    }

    /**
     * 获取重复检测统计
     */
    getDetectionStats() {
        const totalDuplicates = this.duplicateGroups.reduce((sum, group) => sum + group.bookmarks.length, 0);
        const totalGroups = this.duplicateGroups.length;
        
        const typeStats = {};
        this.duplicateGroups.forEach(group => {
            typeStats[group.similarity_type] = (typeStats[group.similarity_type] || 0) + 1;
        });
        
        return {
            total_groups: totalGroups,
            total_duplicates: totalDuplicates,
            potential_savings: totalDuplicates - totalGroups, // 可以删除的书签数
            type_distribution: typeStats
        };
    }

    /**
     * 保存检测结果
     */
    async saveDetectionResults() {
        try {
            await chrome.storage.local.set({
                duplicate_detection_results: {
                    groups: this.duplicateGroups,
                    stats: this.getDetectionStats(),
                    detected_at: Date.now()
                }
            });
            
            console.log('💾 重复检测结果已保存');
        } catch (error) {
            console.error('保存检测结果失败:', error);
        }
    }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DuplicateDetector;
} else {
    window.DuplicateDetector = DuplicateDetector;
}
