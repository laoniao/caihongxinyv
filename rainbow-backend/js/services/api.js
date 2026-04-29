
// API 服务
const ApiService = {
    // 基础请求方法
    request: function(url, options = {}) {
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json'
            },
            timeout: AppConfig.timeout || 30000
        };

        const mergedOptions = { ...defaultOptions, ...options };

        // 添加认证token
        const token = localStorage.getItem('token');
        if (token) {
            mergedOptions.headers['Authorization'] = `Bearer ${token}`;
        }

        return fetch(AppConfig.apiBaseUrl + url, mergedOptions)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                return response.json();
            })
            .catch(error => {
                console.error('API请求失败:', error);
                throw error;
            });
    },

    // GET请求
    get: function(url) {
        return this.request(url, { method: 'GET' });
    },

    // POST请求
    post: function(url, data) {
        return this.request(url, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },

    // PUT请求
    put: function(url, data) {
        return this.request(url, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    },

    // DELETE请求
    delete: function(url) {
        return this.request(url, { method: 'DELETE' });
    },

    // 认证相关API
    auth: {
        // 登录
        login: function(credentials) {
            return ApiService.post('/auth/login', credentials);
        },

        // 登出
        logout: function() {
            return ApiService.post('/auth/logout');
        },

        // 获取当前用户信息
        getCurrentUser: function() {
            return ApiService.get('/auth/me');
        }
    },

    // 学生相关API
    students: {
        // 获取学生列表
        getList: function(params = {}) {
            const queryString = new URLSearchParams(params).toString();
            return ApiService.get(`/students?${queryString}`);
        },

        // 获取学生详情
        getDetail: function(id) {
            return ApiService.get(`/students/${id}`);
        },

        // 创建学生
        create: function(data) {
            return ApiService.post('/students', data);
        },

        // 更新学生
        update: function(id, data) {
            return ApiService.put(`/students/${id}`, data);
        },

        // 删除学生
        delete: function(id) {
            return ApiService.delete(`/students/${id}`);
        },

        // 批量删除学生
        batchDelete: function(ids) {
            return ApiService.post('/students/batch-delete', { ids });
        },

        // 提交量表
        submitScale: function(id, data) {
            return ApiService.post(`/students/${id}/scale`, data);
        },

        // 导入CSV
        importCSV: function(file) {
            const formData = new FormData();
            formData.append('file', file);
            return ApiService.request('/students/import', {
                method: 'POST',
                body: formData
            });
        },

        // 导出CSV
        exportCSV: function() {
            return ApiService.get('/students/export');
        }
    },

    // 聊天相关API
    chat: {
        // 发送消息
        sendMessage: function(data) {
            return ApiService.post('/chat/message', data);
        },

        // 获取聊天历史
        getHistory: function(studentId, params = {}) {
            const queryString = new URLSearchParams(params).toString();
            return ApiService.get(`/chat/history/${studentId}?${queryString}`);
        }
    }
};
