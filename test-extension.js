/**
 * 扩展测试脚本
 * 在Chrome扩展的控制台中运行此脚本来测试各项功能
 */

class ExtensionTester {
    constructor() {
        this.testResults = [];
        this.init();
    }

    init() {
        console.log('🧪 AI书签管理器测试工具启动');
        console.log('使用方法：');
        console.log('- tester.runAllTests() - 运行所有测试');
        console.log('- tester.testBookmarks() - 测试书签功能');
        console.log('- tester.testStorage() - 测试存储功能');
        console.log('- tester.testUI() - 测试UI功能');
        console.log('- tester.showResults() - 显示测试结果');
    }

    /**
     * 运行所有测试
     */
    async runAllTests() {
        console.log('🚀 开始运行所有测试...');
        this.testResults = [];

        await this.testBasicFunctionality();
        await this.testBookmarks();
        await this.testStorage();
        await this.testMessaging();
        await this.testUI();

        this.showResults();
    }

    /**
     * 测试基础功能
     */
    async testBasicFunctionality() {
        console.log('📋 测试基础功能...');

        // 测试Chrome API可用性
        this.addTestResult('Chrome APIs', {
            bookmarks: typeof chrome.bookmarks !== 'undefined',
            storage: typeof chrome.storage !== 'undefined',
            runtime: typeof chrome.runtime !== 'undefined',
            contextMenus: typeof chrome.contextMenus !== 'undefined'
        });

        // 测试扩展权限
        try {
            const permissions = await chrome.permissions.getAll();
            this.addTestResult('扩展权限', {
                hasBookmarks: permissions.permissions.includes('bookmarks'),
                hasStorage: permissions.permissions.includes('storage'),
                hasActiveTab: permissions.permissions.includes('activeTab'),
                hasNotifications: permissions.permissions.includes('notifications')
            });
        } catch (error) {
            this.addTestResult('扩展权限', { error: error.message });
        }
    }

    /**
     * 测试书签功能
     */
    async testBookmarks() {
        console.log('📚 测试书签功能...');

        try {
            // 获取书签树
            const bookmarkTree = await new Promise((resolve) => {
                chrome.bookmarks.getTree(resolve);
            });

            const bookmarkCount = this.countBookmarks(bookmarkTree);
            
            this.addTestResult('书签读取', {
                success: true,
                bookmarkCount: bookmarkCount,
                hasBookmarks: bookmarkCount > 0
            });

            // 测试创建书签
            try {
                const testBookmark = await new Promise((resolve, reject) => {
                    chrome.bookmarks.create({
                        title: '测试书签 - ' + Date.now(),
                        url: 'https://example.com/test'
                    }, (bookmark) => {
                        if (chrome.runtime.lastError) {
                            reject(chrome.runtime.lastError);
                        } else {
                            resolve(bookmark);
                        }
                    });
                });

                this.addTestResult('书签创建', {
                    success: true,
                    bookmarkId: testBookmark.id,
                    title: testBookmark.title
                });

                // 删除测试书签
                await new Promise((resolve) => {
                    chrome.bookmarks.remove(testBookmark.id, resolve);
                });

            } catch (error) {
                this.addTestResult('书签创建', {
                    success: false,
                    error: error.message
                });
            }

        } catch (error) {
            this.addTestResult('书签读取', {
                success: false,
                error: error.message
            });
        }
    }

    /**
     * 测试存储功能
     */
    async testStorage() {
        console.log('💾 测试存储功能...');

        try {
            // 测试写入数据
            const testData = {
                test_key: 'test_value_' + Date.now(),
                test_object: {
                    name: 'AI书签管理器',
                    version: '1.0.0',
                    timestamp: Date.now()
                }
            };

            await chrome.storage.local.set(testData);
            
            // 测试读取数据
            const retrievedData = await chrome.storage.local.get(Object.keys(testData));
            
            const dataMatches = JSON.stringify(testData) === JSON.stringify(retrievedData);
            
            this.addTestResult('存储功能', {
                writeSuccess: true,
                readSuccess: true,
                dataIntegrity: dataMatches,
                testData: testData,
                retrievedData: retrievedData
            });

            // 清理测试数据
            await chrome.storage.local.remove(Object.keys(testData));

        } catch (error) {
            this.addTestResult('存储功能', {
                success: false,
                error: error.message
            });
        }
    }

    /**
     * 测试消息通信
     */
    async testMessaging() {
        console.log('📡 测试消息通信...');

        try {
            // 测试发送消息给background
            const response = await chrome.runtime.sendMessage({
                action: 'test_message',
                data: 'Hello from tester'
            });

            this.addTestResult('消息通信', {
                success: true,
                response: response
            });

        } catch (error) {
            this.addTestResult('消息通信', {
                success: false,
                error: error.message
            });
        }
    }

    /**
     * 测试UI功能
     */
    async testUI() {
        console.log('🎨 测试UI功能...');

        try {
            // 检查popup文件是否存在
            const popupExists = await this.checkFileExists('popup/popup.html');
            const optionsExists = await this.checkFileExists('options/options.html');
            
            this.addTestResult('UI文件', {
                popupExists: popupExists,
                optionsExists: optionsExists
            });

            // 测试打开options页面
            try {
                chrome.tabs.create({ 
                    url: chrome.runtime.getURL('options/options.html'),
                    active: false 
                });
                
                this.addTestResult('Options页面', {
                    success: true,
                    message: '已在新标签页中打开设置页面'
                });
            } catch (error) {
                this.addTestResult('Options页面', {
                    success: false,
                    error: error.message
                });
            }

        } catch (error) {
            this.addTestResult('UI功能', {
                success: false,
                error: error.message
            });
        }
    }

    /**
     * 检查文件是否存在
     */
    async checkFileExists(path) {
        try {
            const response = await fetch(chrome.runtime.getURL(path));
            return response.ok;
        } catch (error) {
            return false;
        }
    }

    /**
     * 计算书签数量
     */
    countBookmarks(nodes) {
        let count = 0;
        
        function traverse(nodeList) {
            for (const node of nodeList) {
                if (node.url) {
                    count++;
                }
                if (node.children) {
                    traverse(node.children);
                }
            }
        }
        
        traverse(nodes);
        return count;
    }

    /**
     * 添加测试结果
     */
    addTestResult(testName, result) {
        this.testResults.push({
            name: testName,
            result: result,
            timestamp: new Date().toISOString()
        });
    }

    /**
     * 显示测试结果
     */
    showResults() {
        console.log('\n📊 测试结果汇总:');
        console.log('='.repeat(50));
        
        let passedTests = 0;
        let totalTests = this.testResults.length;
        
        this.testResults.forEach((test, index) => {
            const status = this.getTestStatus(test.result);
            const icon = status === 'PASS' ? '✅' : status === 'FAIL' ? '❌' : '⚠️';
            
            console.log(`${icon} ${test.name}: ${status}`);
            
            if (status === 'PASS') passedTests++;
            
            // 显示详细信息
            if (typeof test.result === 'object' && test.result !== null) {
                Object.entries(test.result).forEach(([key, value]) => {
                    if (key !== 'success' && key !== 'error') {
                        console.log(`   ${key}: ${JSON.stringify(value)}`);
                    }
                });
            }
            
            if (test.result.error) {
                console.log(`   错误: ${test.result.error}`);
            }
            
            console.log('');
        });
        
        console.log('='.repeat(50));
        console.log(`📈 总体结果: ${passedTests}/${totalTests} 测试通过`);
        console.log(`📊 通过率: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
        
        if (passedTests === totalTests) {
            console.log('🎉 所有测试通过！扩展基础功能正常。');
        } else {
            console.log('⚠️ 部分测试失败，请检查上述错误信息。');
        }
    }

    /**
     * 获取测试状态
     */
    getTestStatus(result) {
        if (typeof result === 'object' && result !== null) {
            if (result.error) return 'FAIL';
            if (result.success === false) return 'FAIL';
            if (result.success === true) return 'PASS';
            
            // 检查对象中的布尔值
            const values = Object.values(result);
            const hasFailure = values.some(v => v === false);
            const hasSuccess = values.some(v => v === true);
            
            if (hasFailure) return 'WARN';
            if (hasSuccess) return 'PASS';
        }
        
        return result === true ? 'PASS' : 'WARN';
    }

    /**
     * 生成测试报告
     */
    generateReport() {
        const report = {
            timestamp: new Date().toISOString(),
            extensionVersion: '1.0.0',
            testResults: this.testResults,
            summary: {
                total: this.testResults.length,
                passed: this.testResults.filter(t => this.getTestStatus(t.result) === 'PASS').length,
                failed: this.testResults.filter(t => this.getTestStatus(t.result) === 'FAIL').length,
                warnings: this.testResults.filter(t => this.getTestStatus(t.result) === 'WARN').length
            }
        };
        
        console.log('📄 测试报告已生成:');
        console.log(JSON.stringify(report, null, 2));
        
        return report;
    }

    /**
     * 快速健康检查
     */
    async quickHealthCheck() {
        console.log('🏥 快速健康检查...');
        
        const checks = [
            { name: '扩展加载', test: () => typeof chrome !== 'undefined' },
            { name: '书签权限', test: () => typeof chrome.bookmarks !== 'undefined' },
            { name: '存储权限', test: () => typeof chrome.storage !== 'undefined' },
            { name: 'Runtime API', test: () => typeof chrome.runtime !== 'undefined' }
        ];
        
        checks.forEach(check => {
            const result = check.test();
            const icon = result ? '✅' : '❌';
            console.log(`${icon} ${check.name}: ${result ? 'OK' : 'FAIL'}`);
        });
    }
}

// 创建全局测试实例
const tester = new ExtensionTester();

// 导出到全局作用域
if (typeof window !== 'undefined') {
    window.tester = tester;
} else if (typeof global !== 'undefined') {
    global.tester = tester;
}

console.log('✨ 测试工具已准备就绪！输入 tester.runAllTests() 开始测试。');
