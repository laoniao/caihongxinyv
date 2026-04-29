
// 应用配置
const AppConfig = {
    // API基础URL
    apiBaseUrl: '/api',

    // 应用信息
    appName: '彩虹心屿',
    version: '1.0.0',

    // 分页配置
    pagination: {
        pageSize: 10,
        pageSizes: [10, 20, 50, 100]
    },

    // 超时设置
    timeout: 30000,

    // 调试模式
    debug: true
};

// 导出配置
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AppConfig;
}
