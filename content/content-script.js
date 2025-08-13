/**
 * Content Script - 内容脚本
 * 在网页中注入，用于页面分析和数据提取
 */

class BookmarkContentScript {
    constructor() {
        this.pageData = null;
        this.isAnalyzing = false;
        
        this.init();
    }

    /**
     * 初始化内容脚本
     */
    init() {
        // 监听来自扩展的消息
        chrome.runtime.onMessage.addListener(this.handleMessage.bind(this));
        
        // 页面加载完成后提取基础信息
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                this.extractPageData();
            });
        } else {
            this.extractPageData();
        }
        
        console.log('Content Script初始化完成');
    }

    /**
     * 处理来自扩展的消息
     */
    handleMessage(request, sender, sendResponse) {
        switch (request.action) {
            case 'extract_page_data':
                const data = this.extractPageData();
                sendResponse({ success: true, data: data });
                break;
                
            case 'analyze_page_content':
                this.analyzePageContent().then(result => {
                    sendResponse({ success: true, result: result });
                }).catch(error => {
                    sendResponse({ success: false, error: error.message });
                });
                return true; // 保持消息通道开放
                
            default:
                sendResponse({ success: false, error: 'Unknown action' });
        }
    }

    /**
     * 提取页面数据
     */
    extractPageData() {
        if (this.pageData) {
            return this.pageData;
        }

        try {
            this.pageData = {
                // 基础信息
                title: document.title,
                url: window.location.href,
                domain: window.location.hostname,
                
                // Meta信息
                meta: this.extractMetaData(),
                
                // 结构化数据
                structured: this.extractStructuredData(),
                
                // 文本内容
                content: this.extractTextContent(),
                
                // 图片信息
                images: this.extractImages(),
                
                // 链接信息
                links: this.extractLinks(),
                
                // 页面特征
                features: this.detectPageFeatures(),
                
                // 提取时间
                extractedAt: new Date().toISOString()
            };

            return this.pageData;
        } catch (error) {
            console.error('提取页面数据失败:', error);
            return null;
        }
    }

    /**
     * 提取Meta数据
     */
    extractMetaData() {
        const meta = {};
        
        // 标准meta标签
        const metaTags = document.querySelectorAll('meta');
        metaTags.forEach(tag => {
            const name = tag.getAttribute('name') || tag.getAttribute('property');
            const content = tag.getAttribute('content');
            
            if (name && content) {
                meta[name] = content;
            }
        });

        // 特殊处理一些重要的meta信息
        meta.description = meta.description || meta['og:description'] || '';
        meta.keywords = meta.keywords || '';
        meta.author = meta.author || '';
        meta.language = document.documentElement.lang || meta['og:locale'] || 'zh-CN';

        return meta;
    }

    /**
     * 提取结构化数据
     */
    extractStructuredData() {
        const structured = {};

        try {
            // 标题层级
            structured.headings = [];
            const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
            headings.forEach(heading => {
                structured.headings.push({
                    level: parseInt(heading.tagName.charAt(1)),
                    text: heading.textContent.trim(),
                    id: heading.id || ''
                });
            });

            // 导航信息
            structured.navigation = [];
            const navElements = document.querySelectorAll('nav, .nav, .navigation, .menu');
            navElements.forEach(nav => {
                const links = nav.querySelectorAll('a');
                links.forEach(link => {
                    if (link.textContent.trim()) {
                        structured.navigation.push({
                            text: link.textContent.trim(),
                            href: link.href
                        });
                    }
                });
            });

            // 主要内容区域
            const mainContent = document.querySelector('main, .main, .content, article, .article');
            if (mainContent) {
                structured.mainContent = mainContent.textContent.trim().substring(0, 1000);
            }

        } catch (error) {
            console.error('提取结构化数据失败:', error);
        }

        return structured;
    }

    /**
     * 提取文本内容
     */
    extractTextContent() {
        const content = {};

        try {
            // 页面主要文本内容
            const bodyText = document.body.textContent || '';
            content.fullText = bodyText.trim();
            content.summary = bodyText.trim().substring(0, 500);
            content.wordCount = bodyText.trim().split(/\s+/).length;

            // 段落内容
            content.paragraphs = [];
            const paragraphs = document.querySelectorAll('p');
            paragraphs.forEach(p => {
                const text = p.textContent.trim();
                if (text.length > 20) {
                    content.paragraphs.push(text);
                }
            });

            // 列表内容
            content.lists = [];
            const lists = document.querySelectorAll('ul, ol');
            lists.forEach(list => {
                const items = Array.from(list.querySelectorAll('li')).map(li => li.textContent.trim());
                if (items.length > 0) {
                    content.lists.push(items);
                }
            });

        } catch (error) {
            console.error('提取文本内容失败:', error);
        }

        return content;
    }

    /**
     * 提取图片信息
     */
    extractImages() {
        const images = [];

        try {
            const imgElements = document.querySelectorAll('img');
            imgElements.forEach(img => {
                if (img.src && img.src.startsWith('http')) {
                    images.push({
                        src: img.src,
                        alt: img.alt || '',
                        title: img.title || '',
                        width: img.naturalWidth || 0,
                        height: img.naturalHeight || 0
                    });
                }
            });

            // 限制数量避免数据过大
            return images.slice(0, 10);
        } catch (error) {
            console.error('提取图片信息失败:', error);
            return [];
        }
    }

    /**
     * 提取链接信息
     */
    extractLinks() {
        const links = [];

        try {
            const linkElements = document.querySelectorAll('a[href]');
            linkElements.forEach(link => {
                const href = link.href;
                const text = link.textContent.trim();
                
                if (href && text && href.startsWith('http')) {
                    links.push({
                        href: href,
                        text: text,
                        title: link.title || ''
                    });
                }
            });

            // 限制数量
            return links.slice(0, 20);
        } catch (error) {
            console.error('提取链接信息失败:', error);
            return [];
        }
    }

    /**
     * 检测页面特征
     */
    detectPageFeatures() {
        const features = [];

        try {
            // 检测页面类型
            if (document.querySelector('article, .article, .post')) {
                features.push('article');
            }
            
            if (document.querySelector('.shop, .product, .cart, .checkout')) {
                features.push('ecommerce');
            }
            
            if (document.querySelector('form, input[type="search"]')) {
                features.push('interactive');
            }
            
            if (document.querySelector('video, .video')) {
                features.push('video');
            }
            
            if (document.querySelector('.blog, .news')) {
                features.push('blog');
            }
            
            if (document.querySelector('.doc, .documentation, .api')) {
                features.push('documentation');
            }
            
            if (document.querySelector('.tool, .calculator, .converter')) {
                features.push('tool');
            }

            // 检测技术栈
            if (window.React || document.querySelector('[data-reactroot]')) {
                features.push('react');
            }
            
            if (window.Vue || document.querySelector('[data-v-]')) {
                features.push('vue');
            }
            
            if (window.jQuery || window.$) {
                features.push('jquery');
            }

            // 检测内容特征
            const bodyText = document.body.textContent.toLowerCase();
            
            if (bodyText.includes('github') || bodyText.includes('代码') || bodyText.includes('code')) {
                features.push('development');
            }
            
            if (bodyText.includes('教程') || bodyText.includes('tutorial') || bodyText.includes('学习')) {
                features.push('tutorial');
            }
            
            if (bodyText.includes('新闻') || bodyText.includes('news') || bodyText.includes('资讯')) {
                features.push('news');
            }

        } catch (error) {
            console.error('检测页面特征失败:', error);
        }

        return features;
    }

    /**
     * 分析页面内容（深度分析）
     */
    async analyzePageContent() {
        if (this.isAnalyzing) {
            throw new Error('页面分析正在进行中');
        }

        this.isAnalyzing = true;

        try {
            // 获取页面数据
            const pageData = this.extractPageData();
            
            // 进行内容分析
            const analysis = {
                // 页面类型分析
                pageType: this.analyzePageType(pageData),
                
                // 内容质量分析
                contentQuality: this.analyzeContentQuality(pageData),
                
                // 技术特征分析
                technicalFeatures: this.analyzeTechnicalFeatures(pageData),
                
                // 用户体验分析
                userExperience: this.analyzeUserExperience(),
                
                // 分析时间
                analyzedAt: new Date().toISOString()
            };

            return analysis;
        } catch (error) {
            console.error('页面内容分析失败:', error);
            throw error;
        } finally {
            this.isAnalyzing = false;
        }
    }

    /**
     * 分析页面类型
     */
    analyzePageType(pageData) {
        const features = pageData.features || [];
        const domain = pageData.domain || '';
        const title = pageData.title || '';
        const content = pageData.content?.summary || '';

        // 基于特征判断
        if (features.includes('ecommerce')) return 'ecommerce';
        if (features.includes('article') || features.includes('blog')) return 'article';
        if (features.includes('documentation')) return 'documentation';
        if (features.includes('tool')) return 'tool';
        if (features.includes('video')) return 'video';
        if (features.includes('news')) return 'news';

        // 基于域名判断
        if (domain.includes('github.com')) return 'development';
        if (domain.includes('stackoverflow.com')) return 'qa';
        if (domain.includes('youtube.com')) return 'video';
        if (domain.includes('zhihu.com')) return 'qa';
        if (domain.includes('csdn.net')) return 'development';

        // 基于标题和内容判断
        const text = (title + ' ' + content).toLowerCase();
        if (text.includes('tutorial') || text.includes('教程')) return 'tutorial';
        if (text.includes('download') || text.includes('下载')) return 'download';
        if (text.includes('login') || text.includes('登录')) return 'login';

        return 'general';
    }

    /**
     * 分析内容质量
     */
    analyzeContentQuality(pageData) {
        const content = pageData.content || {};
        const wordCount = content.wordCount || 0;
        const paragraphs = content.paragraphs || [];
        const headings = pageData.structured?.headings || [];

        let score = 0;

        // 字数评分
        if (wordCount > 1000) score += 3;
        else if (wordCount > 500) score += 2;
        else if (wordCount > 100) score += 1;

        // 结构评分
        if (headings.length > 3) score += 2;
        else if (headings.length > 0) score += 1;

        // 段落评分
        if (paragraphs.length > 5) score += 2;
        else if (paragraphs.length > 2) score += 1;

        return {
            score: Math.min(score, 10),
            wordCount: wordCount,
            structureScore: headings.length > 0 ? 'good' : 'poor',
            readability: paragraphs.length > 3 ? 'good' : 'fair'
        };
    }

    /**
     * 分析技术特征
     */
    analyzeTechnicalFeatures(pageData) {
        const features = pageData.features || [];
        
        return {
            framework: features.filter(f => ['react', 'vue', 'jquery'].includes(f)),
            pageType: features.filter(f => ['article', 'ecommerce', 'tool'].includes(f)),
            interactive: features.includes('interactive'),
            responsive: window.innerWidth !== document.documentElement.clientWidth
        };
    }

    /**
     * 分析用户体验
     */
    analyzeUserExperience() {
        const loadTime = performance.timing ? 
            performance.timing.loadEventEnd - performance.timing.navigationStart : 0;
        
        return {
            loadTime: loadTime,
            hasSearch: !!document.querySelector('input[type="search"], .search'),
            hasNavigation: !!document.querySelector('nav, .nav'),
            mobileOptimized: !!document.querySelector('meta[name="viewport"]'),
            accessibility: {
                hasAltTexts: document.querySelectorAll('img[alt]').length > 0,
                hasHeadings: document.querySelectorAll('h1, h2, h3').length > 0,
                hasLabels: document.querySelectorAll('label').length > 0
            }
        };
    }
}

// 初始化内容脚本
const contentScript = new BookmarkContentScript();

console.log('Content Script已加载');
