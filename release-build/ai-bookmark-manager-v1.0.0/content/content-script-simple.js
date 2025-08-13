/**
 * 简化版Content Script
 * 用于测试基本功能
 */

console.log('🌐 Content Script 已加载:', window.location.href);

// 监听来自Service Worker的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('📨 Content Script 收到消息:', request);
    
    try {
        switch (request.action) {
            case 'analyze_page':
                // 分析当前页面
                const pageInfo = {
                    title: document.title,
                    url: window.location.href,
                    description: getPageDescription(),
                    keywords: getPageKeywords(),
                    content: getPageContent()
                };
                
                console.log('📄 页面信息:', pageInfo);
                
                // 发送给Service Worker进行AI分析
                chrome.runtime.sendMessage({
                    action: 'process_page_analysis',
                    pageInfo: pageInfo
                });
                
                sendResponse({
                    success: true,
                    message: '页面分析已开始'
                });
                break;
                
            case 'highlight_text':
                // 高亮显示文本
                if (request.text) {
                    highlightText(request.text);
                    sendResponse({
                        success: true,
                        message: '文本已高亮'
                    });
                }
                break;

            case 'show_bookmark_success':
                // 显示书签创建成功提示
                showPageNotification('✅ 已收藏: ' + request.title, 'success');
                sendResponse({
                    success: true,
                    message: '成功提示已显示'
                });
                break;

            case 'show_bookmark_error':
                // 显示书签创建失败提示
                showPageNotification('❌ 收藏失败: ' + request.error, 'error');
                sendResponse({
                    success: true,
                    message: '错误提示已显示'
                });
                break;

            case 'show_analysis_success':
                // 显示AI分析成功提示
                const message = request.message || `✅ AI分析完成: ${request.title}`;
                showPageNotification(message, 'success');
                sendResponse({
                    success: true,
                    message: 'AI分析结果已显示'
                });
                break;

            case 'show_analysis_error':
                // 显示AI分析失败提示
                showPageNotification('❌ AI分析失败: ' + request.error, 'error');
                sendResponse({
                    success: true,
                    message: 'AI分析错误已显示'
                });
                break;

            default:
                sendResponse({
                    success: false,
                    error: 'Unknown action: ' + request.action
                });
        }
    } catch (error) {
        console.error('❌ Content Script 处理消息时出错:', error);
        sendResponse({
            success: false,
            error: error.message
        });
    }
    
    return true; // 保持消息通道开放
});

/**
 * 获取页面描述
 */
function getPageDescription() {
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
        return metaDesc.getAttribute('content');
    }
    
    // 尝试获取第一段文字
    const firstP = document.querySelector('p');
    if (firstP) {
        return firstP.textContent.substring(0, 200);
    }
    
    return '';
}

/**
 * 获取页面关键词
 */
function getPageKeywords() {
    const metaKeywords = document.querySelector('meta[name="keywords"]');
    if (metaKeywords) {
        return metaKeywords.getAttribute('content').split(',').map(k => k.trim());
    }
    
    // 从标题中提取关键词
    const title = document.title.toLowerCase();
    const commonWords = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
    const words = title.split(/\s+/).filter(word => 
        word.length > 2 && !commonWords.includes(word)
    );
    
    return words.slice(0, 5);
}

/**
 * 获取页面主要内容
 */
function getPageContent() {
    // 尝试获取主要内容区域
    const mainSelectors = [
        'main',
        'article',
        '.content',
        '.main-content',
        '#content',
        '#main'
    ];
    
    for (const selector of mainSelectors) {
        const element = document.querySelector(selector);
        if (element) {
            return element.textContent.substring(0, 1000);
        }
    }
    
    // 如果没有找到主要内容区域，获取body的文本
    return document.body.textContent.substring(0, 1000);
}

/**
 * 高亮显示文本
 */
function highlightText(searchText) {
    // 移除之前的高亮
    removeHighlights();
    
    if (!searchText) return;
    
    const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
        null,
        false
    );
    
    const textNodes = [];
    let node;
    
    while (node = walker.nextNode()) {
        if (node.textContent.toLowerCase().includes(searchText.toLowerCase())) {
            textNodes.push(node);
        }
    }
    
    textNodes.forEach(textNode => {
        const parent = textNode.parentNode;
        const text = textNode.textContent;
        const regex = new RegExp(`(${searchText})`, 'gi');
        
        if (regex.test(text)) {
            const highlightedHTML = text.replace(regex, '<mark class="ai-bookmark-highlight">$1</mark>');
            const wrapper = document.createElement('span');
            wrapper.innerHTML = highlightedHTML;
            
            parent.replaceChild(wrapper, textNode);
        }
    });
}

/**
 * 移除高亮
 */
function removeHighlights() {
    const highlights = document.querySelectorAll('.ai-bookmark-highlight');
    highlights.forEach(highlight => {
        const parent = highlight.parentNode;
        parent.replaceChild(document.createTextNode(highlight.textContent), highlight);
        parent.normalize();
    });
}

/**
 * 显示页面内通知
 */
function showPageNotification(message, type = 'info') {
    // 移除现有通知
    const existingNotification = document.getElementById('ai-bookmark-notification');
    if (existingNotification) {
        existingNotification.remove();
    }

    // 创建通知元素
    const notification = document.createElement('div');
    notification.id = 'ai-bookmark-notification';
    notification.textContent = message;

    // 设置样式
    const bgColor = type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6';
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${bgColor};
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        font-family: -apple-system, BlinkMacSystemFont, sans-serif;
        font-size: 14px;
        font-weight: 500;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        z-index: 999999;
        max-width: 300px;
        word-wrap: break-word;
        animation: slideIn 0.3s ease-out;
    `;

    // 添加到页面
    document.body.appendChild(notification);

    // 3秒后自动移除
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.animation = 'slideOut 0.3s ease-in';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, 300);
        }
    }, 3000);
}

// 页面加载完成后的初始化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
} else {
    initialize();
}

function initialize() {
    console.log('✅ Content Script 初始化完成');
    
    // 添加样式
    addStyles();
    
    // 通知Service Worker页面已准备就绪
    chrome.runtime.sendMessage({
        action: 'page_ready',
        url: window.location.href,
        title: document.title
    }).catch(error => {
        console.log('📡 Service Worker 可能未准备就绪:', error.message);
    });
}

/**
 * 添加样式
 */
function addStyles() {
    const style = document.createElement('style');
    style.textContent = `
        .ai-bookmark-highlight {
            background-color: #fef08a;
            color: #854d0e;
            padding: 1px 2px;
            border-radius: 2px;
            font-weight: 500;
        }

        .ai-bookmark-tooltip {
            position: absolute;
            background: #1f2937;
            color: white;
            padding: 8px 12px;
            border-radius: 6px;
            font-size: 12px;
            z-index: 10000;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            pointer-events: none;
        }

        .ai-bookmark-tooltip::after {
            content: '';
            position: absolute;
            top: 100%;
            left: 50%;
            margin-left: -5px;
            border-width: 5px;
            border-style: solid;
            border-color: #1f2937 transparent transparent transparent;
        }

        @keyframes slideIn {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }

        @keyframes slideOut {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
    `;

    document.head.appendChild(style);
}

// 错误处理
window.addEventListener('error', (event) => {
    console.error('❌ Content Script 错误:', event.error);
});

console.log('🎯 Content Script 加载完成');
