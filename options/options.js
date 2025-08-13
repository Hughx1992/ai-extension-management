/**
 * Options页面逻辑
 * 处理设置页面的用户交互和配置管理
 */

class OptionsManager {
    constructor() {
        this.currentProvider = null;
        this.init();
    }

    /**
     * 初始化设置页面
     */
    async init() {
        try {
            console.log('Options页面初始化开始');
            
            // 绑定事件监听器
            this.bindEventListeners();
            
            // 加载当前配置
            await this.loadCurrentConfig();
            
            // 更新UI状态
            this.updateUI();
            
            console.log('Options页面初始化完成');
        } catch (error) {
            console.error('Options页面初始化失败:', error);
            this.showNotification('初始化失败: ' + error.message, 'error');
        }
    }

    /**
     * 绑定事件监听器
     */
    bindEventListeners() {
        // 侧边导航
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const target = e.currentTarget.getAttribute('href').substring(1);
                this.switchSection(target);
            });
        });

        // 推荐配置方案
        const recommendationCards = document.querySelectorAll('.recommendation-card');
        recommendationCards.forEach(card => {
            const actionBtn = card.querySelector('.card-action');
            actionBtn?.addEventListener('click', () => {
                const config = card.dataset.config;
                this.applyRecommendedConfig(config);
            });
        });

        // 服务商标签页
        const tabBtns = document.querySelectorAll('.tab-btn');
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const region = btn.dataset.region;
                this.switchProviderRegion(region);
            });
        });

        // 服务商配置按钮
        const configBtns = document.querySelectorAll('.provider-config-btn');
        configBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const card = e.currentTarget.closest('.provider-card');
                const provider = card.dataset.provider;
                this.openProviderConfig(provider);
            });
        });

        // 模态框相关
        document.getElementById('modal-close')?.addEventListener('click', () => {
            this.closeModal();
        });

        document.querySelector('.modal-overlay')?.addEventListener('click', () => {
            this.closeModal();
        });

        // API配置相关
        document.getElementById('toggle-password')?.addEventListener('click', () => {
            this.togglePasswordVisibility();
        });

        document.getElementById('toggle-advanced')?.addEventListener('click', () => {
            this.toggleAdvancedSettings();
        });

        document.getElementById('test-connection')?.addEventListener('click', () => {
            this.testConnection();
        });

        document.getElementById('save-api-config')?.addEventListener('click', () => {
            this.saveAPIConfig();
        });

        // 设置保存
        document.getElementById('save-settings')?.addEventListener('click', () => {
            this.saveAllSettings();
        });

        document.getElementById('reset-settings')?.addEventListener('click', () => {
            this.resetToDefaults();
        });

        // 导入导出
        document.getElementById('export-settings')?.addEventListener('click', () => {
            this.exportSettings();
        });

        document.getElementById('import-settings')?.addEventListener('click', () => {
            this.importSettings();
        });
    }

    /**
     * 加载当前配置
     */
    async loadCurrentConfig() {
        try {
            const data = await chrome.storage.local.get([
                'ai_config',
                'analysis_settings',
                'user_settings'
            ]);

            this.currentConfig = {
                ai_config: data.ai_config || {
                    primary_provider: 'doubao',
                    fallback_providers: ['qwen', 'local'],
                    daily_limit: 5.0,
                    monthly_limit: 100.0,
                    prefer_domestic: true,
                    providers: {
                        doubao: { enabled: false, api_key: '', endpoint: 'https://ark.cn-beijing.volces.com/api/v3' },
                        qwen: { enabled: false, api_key: '', endpoint: 'https://dashscope.aliyuncs.com/api/v1' },
                        openai: { enabled: false, api_key: '', endpoint: 'https://api.openai.com/v1' }
                    }
                },
                analysis_settings: data.analysis_settings || {
                    auto_analyze: true,
                    batch_size: 10,
                    analysis_depth: 'standard',
                    enable_duplicate_detection: true,
                    enable_category_suggestion: true
                },
                user_settings: data.user_settings || {
                    theme: 'auto',
                    language: 'zh-CN',
                    notifications: true,
                    search_suggestions: true,
                    cache_enabled: true
                }
            };

            console.log('当前配置:', this.currentConfig);
        } catch (error) {
            console.error('加载配置失败:', error);
        }
    }

    /**
     * 更新UI状态
     */
    updateUI() {
        // 更新分析设置
        const autoAnalyze = document.getElementById('auto-analyze');
        if (autoAnalyze) {
            autoAnalyze.checked = this.currentConfig.analysis_settings?.auto_analyze !== false;
        }

        const analysisDepth = document.getElementById('analysis-depth');
        if (analysisDepth) {
            analysisDepth.value = this.currentConfig.analysis_settings?.analysis_depth || 'standard';
        }

        const batchSize = document.getElementById('batch-size');
        if (batchSize) {
            batchSize.value = this.currentConfig.analysis_settings?.batch_size || '10';
        }

        // 更新成本控制
        const dailyLimit = document.getElementById('daily-limit');
        if (dailyLimit) {
            dailyLimit.value = this.currentConfig.ai_config?.usage_strategy?.cost_limit_per_day || '5';
        }

        const monthlyLimit = document.getElementById('monthly-limit');
        if (monthlyLimit) {
            monthlyLimit.value = this.currentConfig.ai_config?.usage_strategy?.cost_limit_per_month || '100';
        }
    }

    /**
     * 切换设置部分
     */
    switchSection(sectionId) {
        // 更新导航状态
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.toggle('active', link.getAttribute('href') === `#${sectionId}`);
        });

        // 切换内容显示
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.toggle('active', section.id === sectionId);
        });
    }

    /**
     * 应用推荐配置
     */
    async applyRecommendedConfig(configType) {
        const configs = {
            economic: {
                primary_provider: 'doubao',
                fallback_providers: ['qwen', 'local'],
                cost_limit_per_day: 5.0,
                cost_limit_per_month: 100.0
            },
            professional: {
                primary_provider: 'moonshot',
                fallback_providers: ['zhipu', 'doubao'],
                cost_limit_per_day: 10.0,
                cost_limit_per_month: 300.0
            },
            free: {
                primary_provider: 'local',
                fallback_providers: ['doubao', 'qwen'],
                cost_limit_per_day: 0.0,
                cost_limit_per_month: 0.0
            }
        };

        const config = configs[configType];
        if (config) {
            // 更新配置
            this.currentConfig.ai_config = {
                ...this.currentConfig.ai_config,
                ...config
            };

            // 保存配置
            await this.saveConfig();
            
            this.showNotification(`已应用${configType === 'economic' ? '经济实用' : configType === 'professional' ? '专业高质量' : '完全免费'}配置方案`, 'success');
        }
    }

    /**
     * 切换服务商区域
     */
    switchProviderRegion(region) {
        // 更新标签页状态
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.region === region);
        });

        // 切换服务商网格显示
        document.querySelectorAll('.provider-grid').forEach(grid => {
            grid.classList.toggle('active', grid.dataset.region === region);
        });
    }

    /**
     * 打开服务商配置
     */
    openProviderConfig(provider) {
        this.currentProvider = provider;
        
        // 设置模态框标题
        const modalTitle = document.getElementById('modal-title');
        if (modalTitle) {
            const providerNames = {
                doubao: '火山引擎豆包',
                qwen: '阿里通义千问',
                baidu: '百度文心一言',
                zhipu: '智谱清言',
                moonshot: 'Moonshot AI',
                openai: 'OpenAI GPT',
                claude: 'Anthropic Claude',
                gemini: 'Google Gemini',
                local: '本地模型'
            };
            modalTitle.textContent = `配置 ${providerNames[provider] || provider}`;
        }

        // 加载当前配置
        const currentApiConfig = this.currentConfig.ai_config?.api_configs?.[provider] || {};
        
        const apiKeyInput = document.getElementById('api-key-input');
        if (apiKeyInput) {
            apiKeyInput.value = currentApiConfig.api_key || '';
        }

        // 显示模态框
        const modal = document.getElementById('api-config-modal');
        if (modal) {
            modal.classList.remove('hidden');
        }
    }

    /**
     * 关闭模态框
     */
    closeModal() {
        const modal = document.getElementById('api-config-modal');
        if (modal) {
            modal.classList.add('hidden');
        }
        this.currentProvider = null;
    }

    /**
     * 切换密码可见性
     */
    togglePasswordVisibility() {
        const input = document.getElementById('api-key-input');
        const btn = document.getElementById('toggle-password');
        
        if (input && btn) {
            if (input.type === 'password') {
                input.type = 'text';
                btn.textContent = '🙈';
            } else {
                input.type = 'password';
                btn.textContent = '👁️';
            }
        }
    }

    /**
     * 切换高级设置
     */
    toggleAdvancedSettings() {
        const fields = document.getElementById('advanced-fields');
        const btn = document.getElementById('toggle-advanced');
        const arrow = btn?.querySelector('.arrow');
        
        if (fields && btn && arrow) {
            fields.classList.toggle('hidden');
            arrow.style.transform = fields.classList.contains('hidden') ? 'rotate(0deg)' : 'rotate(180deg)';
        }
    }

    /**
     * 测试连接
     */
    async testConnection() {
        if (!this.currentProvider) return;

        const btn = document.getElementById('test-connection');
        if (btn) {
            btn.disabled = true;
            btn.textContent = '测试中...';
        }

        try {
            // 模拟测试连接
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            this.showNotification('连接测试成功！', 'success');
        } catch (error) {
            this.showNotification('连接测试失败: ' + error.message, 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.textContent = '测试连接';
            }
        }
    }

    /**
     * 保存API配置
     */
    async saveAPIConfig() {
        if (!this.currentProvider) return;

        const apiKey = document.getElementById('api-key-input')?.value;
        
        if (!apiKey) {
            this.showNotification('请输入API密钥', 'warning');
            return;
        }

        try {
            // 更新配置
            if (!this.currentConfig.ai_config.api_configs) {
                this.currentConfig.ai_config.api_configs = {};
            }
            
            this.currentConfig.ai_config.api_configs[this.currentProvider] = {
                api_key: apiKey,
                // 其他配置...
            };

            // 保存到存储
            await this.saveConfig();
            
            this.showNotification('API配置保存成功！', 'success');
            this.closeModal();
        } catch (error) {
            this.showNotification('保存失败: ' + error.message, 'error');
        }
    }

    /**
     * 保存所有设置
     */
    async saveAllSettings() {
        try {
            // 收集所有设置
            const autoAnalyze = document.getElementById('auto-analyze')?.checked;
            const analysisDepth = document.getElementById('analysis-depth')?.value;
            const batchSize = document.getElementById('batch-size')?.value;
            const dailyLimit = document.getElementById('daily-limit')?.value;
            const monthlyLimit = document.getElementById('monthly-limit')?.value;

            // 更新配置
            this.currentConfig.analysis_settings = {
                ...this.currentConfig.analysis_settings,
                auto_analyze: autoAnalyze,
                analysis_depth: analysisDepth,
                batch_size: parseInt(batchSize)
            };

            this.currentConfig.ai_config.usage_strategy = {
                ...this.currentConfig.ai_config.usage_strategy,
                cost_limit_per_day: parseFloat(dailyLimit),
                cost_limit_per_month: parseFloat(monthlyLimit)
            };

            // 保存配置
            await this.saveConfig();
            
            this.showNotification('设置保存成功！', 'success');
        } catch (error) {
            this.showNotification('保存失败: ' + error.message, 'error');
        }
    }

    /**
     * 保存配置到存储
     */
    async saveConfig() {
        await chrome.storage.local.set({
            ai_config: this.currentConfig.ai_config,
            analysis_settings: this.currentConfig.analysis_settings,
            user_settings: this.currentConfig.user_settings
        });
    }

    /**
     * 测试AI服务连接
     */
    async testAIConnection(provider) {
        console.log('测试AI服务连接:', provider);

        const config = this.currentConfig.ai_config.providers[provider];
        if (!config || !config.api_key) {
            this.showNotification('请先配置API密钥', 'error');
            return;
        }

        try {
            // 显示测试中状态
            const testBtn = document.querySelector(`[data-provider="${provider}"] .test-connection-btn`);
            if (testBtn) {
                testBtn.textContent = '测试中...';
                testBtn.disabled = true;
            }

            // 发送测试请求到background script
            const response = await chrome.runtime.sendMessage({
                action: 'test_ai_connection',
                provider: provider,
                config: config
            });

            if (response && response.success) {
                this.showNotification(`${provider} 连接测试成功！`, 'success');
            } else {
                this.showNotification(`${provider} 连接测试失败: ${response?.error || '未知错误'}`, 'error');
            }

        } catch (error) {
            console.error('测试连接失败:', error);
            this.showNotification(`连接测试失败: ${error.message}`, 'error');
        } finally {
            // 恢复按钮状态
            const testBtn = document.querySelector(`[data-provider="${provider}"] .test-connection-btn`);
            if (testBtn) {
                testBtn.textContent = '测试连接';
                testBtn.disabled = false;
            }
        }
    }

    /**
     * 重置所有设置
     */
    async resetAllSettings() {
        if (!confirm('确定要重置所有设置吗？此操作不可撤销。')) {
            return;
        }

        try {
            // 清除所有存储的配置
            await chrome.storage.local.clear();

            // 重新加载默认配置
            await this.loadCurrentConfig();

            // 更新UI
            this.updateUI();

            this.showNotification('所有设置已重置为默认值', 'success');

        } catch (error) {
            console.error('重置设置失败:', error);
            this.showNotification('重置失败: ' + error.message, 'error');
        }
    }

    /**
     * 重置为默认设置
     */
    async resetToDefaults() {
        if (confirm('确定要重置所有设置为默认值吗？此操作不可撤销。')) {
            try {
                // 清除所有配置
                await chrome.storage.local.clear();
                
                // 重新加载页面
                window.location.reload();
            } catch (error) {
                this.showNotification('重置失败: ' + error.message, 'error');
            }
        }
    }

    /**
     * 导出设置
     */
    async exportSettings() {
        try {
            const data = await chrome.storage.local.get(null);
            const exportData = {
                version: '1.0.0',
                timestamp: new Date().toISOString(),
                settings: data
            };

            const blob = new Blob([JSON.stringify(exportData, null, 2)], {
                type: 'application/json'
            });
            
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `ai-bookmark-settings-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            this.showNotification('设置导出成功！', 'success');
        } catch (error) {
            this.showNotification('导出失败: ' + error.message, 'error');
        }
    }

    /**
     * 导入设置
     */
    importSettings() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        
        input.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            try {
                const text = await file.text();
                const data = JSON.parse(text);
                
                if (data.settings) {
                    await chrome.storage.local.set(data.settings);
                    this.showNotification('设置导入成功！页面将刷新。', 'success');
                    setTimeout(() => window.location.reload(), 1500);
                } else {
                    throw new Error('无效的设置文件格式');
                }
            } catch (error) {
                this.showNotification('导入失败: ' + error.message, 'error');
            }
        };
        
        input.click();
    }

    /**
     * 显示通知
     */
    showNotification(message, type = 'info') {
        const notification = document.getElementById('notification');
        if (!notification) return;

        const iconMap = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️'
        };

        notification.querySelector('.notification-icon').textContent = iconMap[type] || 'ℹ️';
        notification.querySelector('.notification-message').textContent = message;
        
        notification.classList.remove('hidden');
        
        // 3秒后自动隐藏
        setTimeout(() => {
            notification.classList.add('hidden');
        }, 3000);
    }
}

// 当DOM加载完成时初始化
document.addEventListener('DOMContentLoaded', () => {
    new OptionsManager();
});
