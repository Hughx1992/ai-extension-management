// 权限测试脚本
console.log('🧪 开始权限测试');

// 测试Chrome API可用性
function testChromeAPIs() {
    console.log('📋 测试Chrome API可用性:');
    
    const apis = [
        { name: 'chrome', api: chrome },
        { name: 'chrome.bookmarks', api: chrome?.bookmarks },
        { name: 'chrome.tabs', api: chrome?.tabs },
        { name: 'chrome.storage', api: chrome?.storage },
        { name: 'chrome.runtime', api: chrome?.runtime }
    ];
    
    apis.forEach(({ name, api }) => {
        if (api) {
            console.log(`✅ ${name} - 可用`);
        } else {
            console.log(`❌ ${name} - 不可用`);
        }
    });
}

// 测试tabs权限
function testTabsPermission() {
    console.log('🔗 测试tabs权限:');
    
    if (!chrome || !chrome.tabs) {
        console.log('❌ chrome.tabs API不可用');
        return;
    }
    
    try {
        // 尝试查询当前标签页
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (chrome.runtime.lastError) {
                console.log('❌ tabs权限测试失败:', chrome.runtime.lastError.message);
            } else {
                console.log('✅ tabs权限正常，当前标签页:', tabs[0]?.url);
            }
        });
    } catch (error) {
        console.log('❌ tabs权限测试异常:', error);
    }
}

// 测试bookmarks权限
function testBookmarksPermission() {
    console.log('📚 测试bookmarks权限:');
    
    if (!chrome || !chrome.bookmarks) {
        console.log('❌ chrome.bookmarks API不可用');
        return;
    }
    
    try {
        chrome.bookmarks.getTree((bookmarkTreeNodes) => {
            if (chrome.runtime.lastError) {
                console.log('❌ bookmarks权限测试失败:', chrome.runtime.lastError.message);
            } else {
                let count = 0;
                function countBookmarks(nodes) {
                    for (const node of nodes) {
                        if (node.url) count++;
                        if (node.children) countBookmarks(node.children);
                    }
                }
                countBookmarks(bookmarkTreeNodes);
                console.log(`✅ bookmarks权限正常，共找到 ${count} 个书签`);
            }
        });
    } catch (error) {
        console.log('❌ bookmarks权限测试异常:', error);
    }
}

// 运行所有测试
function runAllTests() {
    console.log('🚀 开始完整权限测试');
    testChromeAPIs();
    testTabsPermission();
    testBookmarksPermission();
    console.log('✅ 权限测试完成');
}

// 如果在popup环境中运行
if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', runAllTests);
} else {
    // 如果在其他环境中运行
    runAllTests();
}

// 导出测试函数供手动调用
if (typeof window !== 'undefined') {
    window.testPermissions = {
        runAllTests,
        testChromeAPIs,
        testTabsPermission,
        testBookmarksPermission
    };
}
