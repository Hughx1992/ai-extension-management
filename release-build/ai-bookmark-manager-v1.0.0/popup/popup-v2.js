// AI书签管理器 - Popup脚本 v2
console.log('🚀 AI书签管理器 v2 启动');

class BookmarkManager {
    constructor() {
        this.bookmarks = [];
        this.currentSearchType = 'all';
        this.init();
    }
    
    async init() {
        console.log('📚 初始化书签管理器');
        
        // 绑定事件
        this.bindEvents();
        
        // 加载书签
        await this.loadBookmarks();
        
        // 显示最近书签
        this.showRecentBookmarks();
        
        console.log('✅ 初始化完成');
    }
    
    bindEvents() {
        console.log('🔗 绑定事件...');

        // 检查元素是否存在
        const searchBtn = document.getElementById('search-btn');
        const searchInput = document.getElementById('search-input');

        if (!searchBtn) {
            console.error('❌ 找不到搜索按钮元素');
            return;
        }
        if (!searchInput) {
            console.error('❌ 找不到搜索输入框元素');
            return;
        }

        console.log('✅ 找到搜索元素，绑定事件');

        // 搜索按钮
        searchBtn.addEventListener('click', () => {
            console.log('🔍 搜索按钮被点击');
            this.performSearch();
        });

        // 搜索输入框回车
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                console.log('⌨️ 回车键搜索');
                this.performSearch();
            }
        });
        
        // 搜索类型切换
        document.querySelectorAll('.option-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                // 更新按钮状态
                document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                
                // 更新搜索类型
                this.currentSearchType = e.target.dataset.type;
                
                // 如果有搜索内容，重新搜索
                const query = document.getElementById('search-input').value.trim();
                if (query) {
                    this.performSearch();
                }
            });
        });
    }
    
    async loadBookmarks() {
        try {
            console.log('📖 加载书签数据...');
            this.updateStatus('加载中...');
            
            const bookmarkTreeNodes = await new Promise((resolve, reject) => {
                chrome.bookmarks.getTree((result) => {
                    if (chrome.runtime.lastError) {
                        reject(new Error(chrome.runtime.lastError.message));
                    } else {
                        resolve(result);
                    }
                });
            });
            
            // 扁平化书签树
            this.bookmarks = [];
            this.flattenBookmarks(bookmarkTreeNodes);
            
            console.log(`📚 加载了 ${this.bookmarks.length} 个书签`);
            this.updateStats();
            this.updateStatus('就绪');
            
        } catch (error) {
            console.error('❌ 加载书签失败:', error);
            this.updateStatus('加载失败', true);
        }
    }
    
    flattenBookmarks(nodes, path = '') {
        for (const node of nodes) {
            if (node.url) {
                // 这是一个书签
                this.bookmarks.push({
                    id: node.id,
                    title: node.title || '无标题',
                    url: node.url,
                    dateAdded: node.dateAdded,
                    path: path
                });
            } else if (node.children) {
                // 这是一个文件夹，递归处理
                const folderPath = path ? `${path} > ${node.title}` : node.title;
                this.flattenBookmarks(node.children, folderPath);
            }
        }
    }
    
    async performSearch() {
        console.log('🔍 开始执行搜索...');

        const searchInput = document.getElementById('search-input');
        if (!searchInput) {
            console.error('❌ 找不到搜索输入框');
            return;
        }

        const query = searchInput.value.trim();
        console.log(`📝 搜索查询: "${query}"`);

        if (!query) {
            console.log('📝 查询为空，显示最近书签');
            this.showRecentBookmarks();
            return;
        }

        console.log(`🔍 搜索: "${query}" (类型: ${this.currentSearchType})`);
        console.log(`📊 当前书签数量: ${this.bookmarks.length}`);
        this.showLoading(true);
        
        try {
            let results = [];
            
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
            
            this.displayResults(results);
            console.log(`✅ 找到 ${results.length} 个结果`);
            
        } catch (error) {
            console.error('❌ 搜索失败:', error);
            this.showError('搜索失败: ' + error.message);
        } finally {
            this.showLoading(false);
        }
    }
    
    searchByTitle(query) {
        const lowerQuery = query.toLowerCase();
        return this.bookmarks.filter(bookmark => 
            bookmark.title.toLowerCase().includes(lowerQuery)
        );
    }
    
    searchByUrl(query) {
        const lowerQuery = query.toLowerCase();
        return this.bookmarks.filter(bookmark => 
            bookmark.url.toLowerCase().includes(lowerQuery)
        );
    }
    
    searchAll(query) {
        const lowerQuery = query.toLowerCase();
        return this.bookmarks.filter(bookmark => 
            bookmark.title.toLowerCase().includes(lowerQuery) ||
            bookmark.url.toLowerCase().includes(lowerQuery)
        );
    }
    
    async aiSearch(query) {
        // 简化版AI搜索 - 基于关键词匹配和相关性评分
        console.log('🤖 执行AI搜索...');
        this.updateStatus('AI分析中...');
        
        // 模拟AI处理延迟
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const results = this.searchAll(query);
        
        // 简单的相关性评分
        results.forEach(bookmark => {
            let score = 0;
            const titleMatch = bookmark.title.toLowerCase().includes(query.toLowerCase());
            const urlMatch = bookmark.url.toLowerCase().includes(query.toLowerCase());
            
            if (titleMatch) score += 10;
            if (urlMatch) score += 5;
            
            bookmark.relevanceScore = score;
        });
        
        // 按相关性排序
        results.sort((a, b) => b.relevanceScore - a.relevanceScore);
        
        this.updateStatus('就绪');
        return results;
    }
    
    showRecentBookmarks() {
        // 显示最近添加的书签
        const recent = [...this.bookmarks]
            .sort((a, b) => b.dateAdded - a.dateAdded)
            .slice(0, 10);
        
        this.displayResults(recent);
    }
    
    displayResults(results) {
        const container = document.getElementById('results-section');
        
        if (results.length === 0) {
            container.innerHTML = '<div class="no-results">📚 暂无结果</div>';
            return;
        }
        
        const html = results.map(bookmark => `
            <div class="result-item" data-url="${bookmark.url}">
                <div class="result-favicon-container">
                    <div class="result-favicon-placeholder">🔗</div>
                </div>
                <div class="result-content">
                    <div class="result-title">${this.escapeHtml(bookmark.title)}</div>
                    <div class="result-url">${this.escapeHtml(bookmark.url)}</div>
                </div>
            </div>
        `).join('');
        
        container.innerHTML = html;

        // 安全地加载favicon
        this.loadFavicons(container, results);

        // 绑定点击事件
        container.querySelectorAll('.result-item').forEach(item => {
            item.addEventListener('click', () => {
                const url = item.dataset.url;
                console.log('🔗 打开链接:', url);

                // 检查Chrome API是否可用
                if (!chrome || !chrome.tabs) {
                    console.error('❌ Chrome tabs API不可用');
                    return;
                }

                try {
                    chrome.tabs.create({ url }, (tab) => {
                        if (chrome.runtime.lastError) {
                            console.error('❌ 创建标签页失败:', chrome.runtime.lastError.message);
                        } else {
                            console.log('✅ 标签页创建成功');
                            window.close();
                        }
                    });
                } catch (error) {
                    console.error('❌ 打开链接异常:', error);
                }
            });
        });
    }

    // 安全地加载favicon
    loadFavicons(container, results) {
        const faviconContainers = container.querySelectorAll('.result-favicon-container');

        faviconContainers.forEach((faviconContainer, index) => {
            const bookmark = results[index];
            if (!bookmark || !bookmark.url) return;

            try {
                const url = new URL(bookmark.url);
                const domain = url.hostname;
                const faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=16`;

                const img = document.createElement('img');
                img.className = 'result-favicon';
                img.src = faviconUrl;
                img.alt = 'favicon';

                img.addEventListener('load', () => {
                    faviconContainer.innerHTML = '';
                    faviconContainer.appendChild(img);
                });

                img.addEventListener('error', () => {
                    // 保持默认的🔗图标
                });

            } catch (error) {
                // 保持默认的🔗图标
            }
        });
    }

    showLoading(show) {
        document.getElementById('loading').style.display = show ? 'block' : 'none';
        if (!show) {
            document.getElementById('no-results').style.display = 'none';
        }
    }
    
    showError(message) {
        const container = document.getElementById('results-section');
        container.innerHTML = `<div class="no-results">❌ ${message}</div>`;
    }
    
    updateStatus(text, isError = false) {
        const status = document.getElementById('ai-status');
        status.textContent = text;
        status.style.background = isError ? 
            'rgba(239, 68, 68, 0.3)' : 
            'rgba(255, 255, 255, 0.2)';
    }
    
    updateStats() {
        document.getElementById('total-bookmarks').textContent = this.bookmarks.length;
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    console.log('📄 DOM加载完成，启动书签管理器');
    new BookmarkManager();
});

// 错误处理
window.addEventListener('error', (event) => {
    console.error('❌ 页面错误:', event.error);
});

console.log('📝 popup-v2.js 加载完成');
