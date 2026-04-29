
// 彩虹心屿主应用
const RainbowApp = {
    // 应用状态
    state: {
        currentUser: null,
        currentPage: 'dashboard',
        isLoading: false
    },

    // 初始化应用
    init: function() {
        console.log('初始化彩虹心屿应用...');

        try {
            // 初始化UI
            this.initUI();

            // 检查登录状态
            this.checkAuth();

            console.log('彩虹心屿应用初始化成功');
        } catch (error) {
            console.error('应用初始化失败:', error);
            Utils.showNotification('应用初始化失败', 'error');
        }
    },

    // 初始化UI
    initUI: function() {
        const container = document.getElementById('app-container');
        container.innerHTML = `
            <div class="app-header">
                <div class="header-content">
                    <h1 class="app-title">🌈 彩虹心屿</h1>
                    <div class="user-info">
                        <span id="username-display"></span>
                        <button id="logout-btn" class="btn btn-primary" style="display: none;">退出登录</button>
                    </div>
                </div>
            </div>

            <div class="app-content">
                <div id="login-form" class="login-container" style="display: none;">
                    <div class="card">
                        <h2>管理员登录</h2>
                        <form id="login-form-element">
                            <div class="form-group">
                                <label class="form-label">用户名</label>
                                <input type="text" id="login-username" class="form-input" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label">密码</label>
                                <input type="password" id="login-password" class="form-input" required>
                            </div>
                            <button type="submit" class="btn btn-primary">登录</button>
                        </form>
                    </div>
                </div>

                <div id="dashboard" class="dashboard" style="display: none;">
                    <div class="dashboard-header">
                        <h2>学生管理</h2>
                        <div class="hero-buttons">
                            <button id="add-student-btn" class="btn btn-success">添加学生</button>
                        </div>
                    </div>

                    <div class="student-list" id="student-list">
                        <div class="loading">
                            <div class="spinner"></div>
                            <p>加载中...</p>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // 绑定事件
        this.bindEvents();
    },

    // 绑定事件
    bindEvents: function() {
        // 登录表单提交
        const loginForm = document.getElementById('login-form-element');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleLogin();
            });
        }

        // 退出登录
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                this.handleLogout();
            });
        }

        // 添加学生按钮
        const addStudentBtn = document.getElementById('add-student-btn');
        if (addStudentBtn) {
            addStudentBtn.addEventListener('click', () => {
                this.showAddStudentModal();
            });
        }
    },

    // 检查登录状态
    checkAuth: function() {
        const userStr = localStorage.getItem('user');
        if (userStr) {
            try {
                // 已登录，从localStorage获取用户信息
                this.state.currentUser = JSON.parse(userStr);
                this.showDashboard();
            } catch (error) {
                console.error('解析用户信息失败:', error);
                localStorage.removeItem('user');
                this.showLoginForm();
            }
        } else {
            // 未登录，显示登录表单
            this.showLoginForm();
        }
    },

    // 显示登录表单
    showLoginForm: function() {
        document.getElementById('login-form').style.display = 'block';
        document.getElementById('dashboard').style.display = 'none';
        document.getElementById('logout-btn').style.display = 'none';
    },

    // 显示仪表板
    showDashboard: function() {
        document.getElementById('login-form').style.display = 'none';
        document.getElementById('dashboard').style.display = 'block';
        document.getElementById('logout-btn').style.display = 'block';
        document.getElementById('username-display').textContent = this.state.currentUser.username || '管理员';

        // 初始化增强功能
        if (typeof initEnhancements === 'function') {
            initEnhancements(this.state.currentUser.role || 'admin');
        }

        // 加载学生列表
        this.loadStudentList();
    },

    // 处理登录
    handleLogin: function() {
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;

        this.state.isLoading = true;

        // 后端API期望的参数格式是 { role, userId, password }
        ApiService.auth.login({ role: 'admin', userId: username, password })
            .then(response => {
                if (response.success) {
                    // 保存用户信息，确保包含角色信息
                    const user = {
                        id: response.user.id,
                        username: response.user.userId || username,
                        role: response.user.role || 'admin',
                        name: response.user.name || '管理员'
                    };
                    localStorage.setItem('user', JSON.stringify(user));
                    this.state.currentUser = user;
                    Utils.showNotification('登录成功', 'success');
                    this.showDashboard();
                } else {
                    throw new Error('登录失败');
                }
            })
            .catch(error => {
                console.error('登录失败:', error);
                Utils.showNotification('登录失败，请检查用户名和密码', 'error');
            })
            .finally(() => {
                this.state.isLoading = false;
            });
    },

    // 处理登出
    handleLogout: function() {
        localStorage.removeItem('user');
        this.state.currentUser = null;
        Utils.showNotification('已退出登录', 'info');
        this.showLoginForm();
    },

    // 加载学生列表
    loadStudentList: function() {
        const studentList = document.getElementById('student-list');
        studentList.innerHTML = `
            <div class="loading">
                <div class="spinner"></div>
                <p>加载中...</p>
            </div>
        `;

        ApiService.students.getList()
            .then(students => {
                if (students.length === 0) {
                    studentList.innerHTML = '<p class="empty-message">暂无学生数据</p>';
                    return;
                }

                const table = document.createElement('table');
                table.className = 'table student-table';
                table.innerHTML = `
                    <thead>
                        <tr>
                            <th>选择</th>
                            <th>ID</th>
                            <th>姓名</th>
                            <th>出勤率</th>
                            <th>风险等级</th>
                            <th>操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${students.map(student => {
                            // 根据风险等级设置颜色
                            let riskColor = '#2ecc71'; // 绿色
                            if (student.riskLevel === '中等风险') riskColor = '#f39c12'; // 橙色
                            else if (student.riskLevel === '高风险') riskColor = '#e74c3c'; // 红色

                            return `
                            <tr data-student-id="${student.id}">
                                <td><input type="checkbox" class="student-checkbox" data-student-id="${student.id}"></td>
                                <td>${student.id || ''}</td>
                                <td>${student.name || ''}</td>
                                <td>${(student.attendance_rate * 100).toFixed(1)}%</td>
                                <td><span style="color: ${riskColor}; font-weight: bold;">${student.riskLevel || '未知'}</span></td>
                                <td>
                                    <button class="btn btn-primary" onclick="RainbowApp.viewStudent('${student.id}')">查看</button>
                                    <button class="btn btn-danger" onclick="RainbowApp.deleteStudent('${student.id}')">删除</button>
                                </td>
                            </tr>
                        `;}).join('')}
                    </tbody>
                `;

                studentList.innerHTML = '';
                studentList.appendChild(table);
            })
            .catch(error => {
                console.error('加载学生列表失败:', error);
                studentList.innerHTML = '<p class="error-message">加载学生列表失败</p>';
                Utils.showNotification('加载学生列表失败', 'error');
            });
    },

    // 查看学生详情
    viewStudent: function(studentId) {
        ApiService.students.getDetail(studentId)
            .then(student => {
                // 显示学生详情
                const details = `学生详情：\nID：${student.id}\n姓名：${student.name}\n出勤率：${student.attendance_rate || 'N/A'}\n消费频率标准差：${student.consumption_frequency_std || 'N/A'}\n消费金额变化：${student.consumption_amount_change || 'N/A'}\nGPA波动：${student.gpa_volatility || 'N/A'}\nGPA趋势：${student.gpa_trend || 'N/A'}\n平台登录频率：${student.platform_login_frequency || 'N/A'}\n学习活动水平：${student.learning_activity_level || 'N/A'}\nPHQ-9分数：${student.phq9_score || 'N/A'}\nGAD-7分数：${student.gad7_score || 'N/A'}\n风险等级：${student.riskLevel || 'N/A'}\n风险分数：${student.riskScore || 'N/A'}\n关注点：${student.concerns ? student.concerns.join(', ') : '无'}
`;
                alert(details);
            })
            .catch(error => {
                console.error('获取学生详情失败:', error);
                Utils.showNotification('获取学生详情失败', 'error');
            });
    },

    // 删除学生
    deleteStudent: function(studentId) {
        Utils.confirm('确定要删除该学生吗？', () => {
            ApiService.students.delete(studentId)
                .then(() => {
                    Utils.showNotification('删除成功', 'success');
                    this.loadStudentList();
                })
                .catch(error => {
                    console.error('删除学生失败:', error);
                    Utils.showNotification('删除学生失败', 'error');
                });
        });
    },

    // 显示添加学生模态框
    showAddStudentModal: function() {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3 class="modal-title">添加学生</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <form id="add-student-form">
                    <div class="form-group">
                        <label class="form-label">姓名</label>
                        <input type="text" name="name" class="form-input" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">出勤率 (0-1)</label>
                        <input type="number" name="attendance_rate" class="form-input" step="0.01" min="0" max="1" value="0.8">
                    </div>
                    <div class="form-group">
                        <label class="form-label">消费频率标准差</label>
                        <input type="number" name="consumption_frequency_std" class="form-input" step="0.01" value="0">
                    </div>
                    <div class="form-group">
                        <label class="form-label">消费金额变化</label>
                        <input type="number" name="consumption_amount_change" class="form-input" step="0.01" value="0">
                    </div>
                    <div class="form-group">
                        <label class="form-label">GPA波动</label>
                        <input type="number" name="gpa_volatility" class="form-input" step="0.01" value="0">
                    </div>
                    <div class="form-group">
                        <label class="form-label">GPA趋势</label>
                        <input type="number" name="gpa_trend" class="form-input" step="0.01" value="0">
                    </div>
                    <div class="form-group">
                        <label class="form-label">平台登录频率</label>
                        <input type="number" name="platform_login_frequency" class="form-input" step="0.01" value="0">
                    </div>
                    <div class="form-group">
                        <label class="form-label">学习活动水平</label>
                        <input type="number" name="learning_activity_level" class="form-input" step="0.01" value="0">
                    </div>
                    <button type="submit" class="btn btn-primary">提交</button>
                </form>
            </div>
        `;

        document.body.appendChild(modal);

        // 关闭模态框
        modal.querySelector('.modal-close').addEventListener('click', () => {
            document.body.removeChild(modal);
        });

        // 提交表单
        modal.querySelector('#add-student-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const studentData = {
                name: formData.get('name'),
                attendance_rate: parseFloat(formData.get('attendance_rate')) || 0.8,
                consumption_frequency_std: parseFloat(formData.get('consumption_frequency_std')) || 0,
                consumption_amount_change: parseFloat(formData.get('consumption_amount_change')) || 0,
                gpa_volatility: parseFloat(formData.get('gpa_volatility')) || 0,
                gpa_trend: parseFloat(formData.get('gpa_trend')) || 0,
                platform_login_frequency: parseFloat(formData.get('platform_login_frequency')) || 0,
                learning_activity_level: parseFloat(formData.get('learning_activity_level')) || 0
            };

            ApiService.students.create(studentData)
                .then(() => {
                    Utils.showNotification('添加学生成功', 'success');
                    document.body.removeChild(modal);
                    this.loadStudentList();
                })
                .catch(error => {
                    console.error('添加学生失败:', error);
                    Utils.showNotification('添加学生失败', 'error');
                });
        });
    }
};
