/**
 * AI服务提供商基础类和具体实现
 */

/**
 * AI服务提供商基础类
 */
class BaseAIProvider {
    constructor(name) {
        this.name = name;
        this.rateLimiter = new RateLimiter();
    }

    /**
     * 分析文本
     */
    async analyze(prompt, config) {
        throw new Error('analyze方法必须被子类实现');
    }

    /**
     * 获取服务状态
     */
    async getStatus(config) {
        throw new Error('getStatus方法必须被子类实现');
    }

    /**
     * 解析AI响应
     */
    parseResponse(response) {
        try {
            // 尝试解析JSON
            const parsed = JSON.parse(response);
            return parsed;
        } catch (error) {
            // 如果不是JSON，尝试提取JSON部分
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                try {
                    return JSON.parse(jsonMatch[0]);
                } catch (e) {
                    console.warn('无法解析AI响应为JSON:', response);
                    return {
                        category: '未知',
                        tags: [],
                        description: response.substring(0, 50),
                        usefulness: 5,
                        language: 'zh',
                        type: 'unknown'
                    };
                }
            }
            
            // 返回默认结构
            return {
                category: '未知',
                tags: [],
                description: response.substring(0, 50),
                usefulness: 5,
                language: 'zh',
                type: 'unknown'
            };
        }
    }
}

/**
 * 火山引擎豆包服务提供商
 */
class DoubaoProvider extends BaseAIProvider {
    constructor() {
        super('doubao');
        this.endpoint = 'https://ark.cn-beijing.volces.com/api/v3';
    }

    async analyze(prompt, config) {
        const url = `${config.endpoint || this.endpoint}/chat/completions`;
        
        const payload = {
            model: config.model || 'ep-20241127140820-8xqzx',
            messages: [
                {
                    role: 'user',
                    content: prompt
                }
            ],
            max_tokens: 500,
            temperature: 0.3
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config.api_key}`
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`豆包API请求失败: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;
        
        if (!content) {
            throw new Error('豆包API返回空内容');
        }

        return {
            ...this.parseResponse(content),
            cost: this.calculateCost(data.usage),
            raw_response: content
        };
    }

    async getStatus(config) {
        try {
            const response = await fetch(`${config.endpoint || this.endpoint}/models`, {
                headers: {
                    'Authorization': `Bearer ${config.api_key}`
                }
            });
            
            return {
                available: response.ok,
                latency: response.ok ? 'good' : 'error',
                models: response.ok ? ['ep-20241127140820-8xqzx'] : []
            };
        } catch (error) {
            return {
                available: false,
                error: error.message
            };
        }
    }

    calculateCost(usage) {
        // 豆包的计费规则（示例）
        const inputCost = (usage?.prompt_tokens || 0) * 0.0001;
        const outputCost = (usage?.completion_tokens || 0) * 0.0002;
        return inputCost + outputCost;
    }
}

/**
 * 阿里通义千问服务提供商
 */
class QwenProvider extends BaseAIProvider {
    constructor() {
        super('qwen');
        this.endpoint = 'https://dashscope.aliyuncs.com/api/v1';
    }

    async analyze(prompt, config) {
        const url = `${config.endpoint || this.endpoint}/services/aigc/text-generation/generation`;
        
        const payload = {
            model: config.model || 'qwen-turbo',
            input: {
                messages: [
                    {
                        role: 'user',
                        content: prompt
                    }
                ]
            },
            parameters: {
                max_tokens: 500,
                temperature: 0.3
            }
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config.api_key}`
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`通义千问API请求失败: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        const content = data.output?.text;
        
        if (!content) {
            throw new Error('通义千问API返回空内容');
        }

        return {
            ...this.parseResponse(content),
            cost: this.calculateCost(data.usage),
            raw_response: content
        };
    }

    async getStatus(config) {
        try {
            // 通义千问的健康检查
            const response = await fetch(`${config.endpoint || this.endpoint}/services/aigc/text-generation/generation`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${config.api_key}`
                },
                body: JSON.stringify({
                    model: 'qwen-turbo',
                    input: { messages: [{ role: 'user', content: 'test' }] },
                    parameters: { max_tokens: 1 }
                })
            });
            
            return {
                available: response.ok,
                latency: response.ok ? 'good' : 'error',
                models: response.ok ? ['qwen-turbo', 'qwen-plus'] : []
            };
        } catch (error) {
            return {
                available: false,
                error: error.message
            };
        }
    }

    calculateCost(usage) {
        // 通义千问的计费规则（示例）
        const inputCost = (usage?.input_tokens || 0) * 0.0001;
        const outputCost = (usage?.output_tokens || 0) * 0.0002;
        return inputCost + outputCost;
    }
}

/**
 * OpenAI服务提供商
 */
class OpenAIProvider extends BaseAIProvider {
    constructor() {
        super('openai');
        this.endpoint = 'https://api.openai.com/v1';
    }

    async analyze(prompt, config) {
        const url = `${config.endpoint || this.endpoint}/chat/completions`;
        
        const payload = {
            model: config.model || 'gpt-3.5-turbo',
            messages: [
                {
                    role: 'user',
                    content: prompt
                }
            ],
            max_tokens: 500,
            temperature: 0.3
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config.api_key}`
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`OpenAI API请求失败: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;
        
        if (!content) {
            throw new Error('OpenAI API返回空内容');
        }

        return {
            ...this.parseResponse(content),
            cost: this.calculateCost(data.usage),
            raw_response: content
        };
    }

    async getStatus(config) {
        try {
            const response = await fetch(`${config.endpoint || this.endpoint}/models`, {
                headers: {
                    'Authorization': `Bearer ${config.api_key}`
                }
            });
            
            return {
                available: response.ok,
                latency: response.ok ? 'good' : 'error',
                models: response.ok ? ['gpt-3.5-turbo', 'gpt-4'] : []
            };
        } catch (error) {
            return {
                available: false,
                error: error.message
            };
        }
    }

    calculateCost(usage) {
        // OpenAI的计费规则
        const inputCost = (usage?.prompt_tokens || 0) * 0.0015 / 1000;
        const outputCost = (usage?.completion_tokens || 0) * 0.002 / 1000;
        return inputCost + outputCost;
    }
}

/**
 * 简单的速率限制器
 */
class RateLimiter {
    constructor(maxRequests = 10, timeWindow = 60000) {
        this.maxRequests = maxRequests;
        this.timeWindow = timeWindow;
        this.requests = [];
    }

    canMakeRequest() {
        const now = Date.now();
        this.requests = this.requests.filter(time => now - time < this.timeWindow);
        return this.requests.length < this.maxRequests;
    }

    recordRequest() {
        this.requests.push(Date.now());
    }
}

// 其他服务提供商的占位符实现
class BaiduProvider extends BaseAIProvider {
    constructor() { super('baidu'); }
    async analyze() { throw new Error('百度文心一言暂未实现'); }
    async getStatus() { return { available: false, reason: '暂未实现' }; }
}

class ZhipuProvider extends BaseAIProvider {
    constructor() { super('zhipu'); }
    async analyze() { throw new Error('智谱清言暂未实现'); }
    async getStatus() { return { available: false, reason: '暂未实现' }; }
}

class ClaudeProvider extends BaseAIProvider {
    constructor() { super('claude'); }
    async analyze() { throw new Error('Claude暂未实现'); }
    async getStatus() { return { available: false, reason: '暂未实现' }; }
}

class GeminiProvider extends BaseAIProvider {
    constructor() { super('gemini'); }
    async analyze() { throw new Error('Gemini暂未实现'); }
    async getStatus() { return { available: false, reason: '暂未实现' }; }
}

class OllamaProvider extends BaseAIProvider {
    constructor() { super('ollama'); }
    async analyze() { throw new Error('Ollama暂未实现'); }
    async getStatus() { return { available: false, reason: '暂未实现' }; }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        BaseAIProvider,
        DoubaoProvider,
        QwenProvider,
        OpenAIProvider,
        BaiduProvider,
        ZhipuProvider,
        ClaudeProvider,
        GeminiProvider,
        OllamaProvider,
        RateLimiter
    };
} else {
    window.BaseAIProvider = BaseAIProvider;
    window.DoubaoProvider = DoubaoProvider;
    window.QwenProvider = QwenProvider;
    window.OpenAIProvider = OpenAIProvider;
    window.BaiduProvider = BaiduProvider;
    window.ZhipuProvider = ZhipuProvider;
    window.ClaudeProvider = ClaudeProvider;
    window.GeminiProvider = GeminiProvider;
    window.OllamaProvider = OllamaProvider;
    window.RateLimiter = RateLimiter;
}
