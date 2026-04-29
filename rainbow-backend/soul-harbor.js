// soul-harbor.js - 心灵港湾页面JavaScript
const API_BASE = '/api';
let currentUser = null;
let isTeacher = false;

// 检查登录状态
function checkLoginState() {
    const userRole = localStorage.getItem('userRole');
    const userName = localStorage.getItem('userName');

    if (userRole && userName) {
        currentUser = { name: userName, id: localStorage.getItem('userId') };
        isTeacher = userRole === 'teacher';
        loadContent();
    } else {
        window.location.href = 'home.html';
    }
}

// 加载心灵港湾内容
async function loadContent() {
    try {
        const res = await fetch(`${API_BASE}/soul-harbor`);
        const data = await res.json();

        if (data.success && data.data) {
            renderContent(data.data);
        } else {
            alert('加载内容失败');
        }
    } catch (err) {
        console.error('加载内容失败:', err);
        alert('网络错误');
    }
}

// 渲染内容
function renderContent(contents) {
    const grid = document.getElementById('contentGrid');

    if (isTeacher) {
        // 教师端：显示管理界面
        grid.innerHTML = `
            <div style="display: flex; gap: 1rem; margin-bottom: 2rem;">
                <button class="btn btn-primary" onclick="showAddModal()">
                    <i class="fas fa-plus"></i> 添加内容
                </button>
                <button class="btn btn-secondary" onclick="loadContent()">
                    <i class="fas fa-sync-alt"></i> 刷新
                </button>
            </div>
            <div class="manage-list">
                ${contents.map(item => `
                    <div class="manage-item" data-id="${item.id}">
                        <div class="manage-item-header">
                            <div class="manage-item-icon">
                                <i class="fas ${item.type === 'video' ? 'fa-video' : 'fa-music'}"></i>
                            </div>
                            <div class="manage-item-info">
                                <div class="manage-item-title">${item.title}</div>
                                <div class="manage-item-type type-${item.type}">${item.type === 'video' ? '视频' : '音乐'}</div>
                                <div class="manage-item-desc">${item.content}</div>
                            </div>
                        </div>
                        <div class="manage-item-actions">
                            <button class="delete-btn" onclick="deleteContent(${item.id})">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    } else {
        // 学生端：显示浏览界面
        grid.innerHTML = contents.map(item => {
            const iconClass = item.type === 'video' ? 'fa-video' : 'fa-music';
            const typeLabel = item.type === 'video' ? '视频' : '音乐';

            return `
                <div class="content-card">
                    <div class="card-header">
                        <div class="card-icon">
                            <i class="fas ${iconClass}"></i>
                        </div>
                        <div class="card-type type-${item.type}">${typeLabel}</div>
                    </div>
                    <div class="card-title">${item.title}</div>
                    <div class="card-description">${item.content}</div>
                    ${item.url ? `<a href="${item.url}" target="_blank" class="card-link">
                        <i class="fas fa-external-link-alt"></i> 查看资源
                    </a>` : ''}
                </div>
            `;
        }).join('');
    }
}

// 显示添加模态框
function showAddModal() {
    document.getElementById('addModal').style.display = 'flex';
}

// 关闭添加模态框
function hideAddModal() {
    document.getElementById('addModal').style.display = 'none';
    clearForm();
}

// 清空表单
function clearForm() {
    document.getElementById('titleInput').value = '';
    document.getElementById('descInput').value = '';
    document.getElementById('urlInput').value = '';
    document.getElementById('typeInput').value = 'video';
}

// 添加内容
async function addContent() {
    const title = document.getElementById('titleInput').value.trim();
    const type = document.getElementById('typeInput').value;
    const content = document.getElementById('descInput').value.trim();
    const url = document.getElementById('urlInput').value.trim();

    if (!title || !content) {
        alert('请填写标题和描述');
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/soul-harbor`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title,
                type,
                content,
                url,
                createdBy: currentUser.name
            })
        });

        const data = await res.json();

        if (data.success) {
            alert('添加成功');
            hideAddModal();
            loadContent();
        } else {
            alert(data.message || '添加失败');
        }
    } catch (err) {
        console.error('添加失败:', err);
        alert('网络错误');
    }
}

// 上传文件
async function uploadFile() {
    const title = document.getElementById('titleInput').value.trim();
    const type = document.getElementById('typeInput').value;
    const content = document.getElementById('descInput').value.trim();
    const fileInput = document.getElementById('fileInput');
    const file = fileInput.files[0];

    if (!title || !content || !file) {
        alert('请填写标题、描述并选择文件');
        return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('type', type);
    formData.append('content', content);
    formData.append('createdBy', currentUser.name);
    formData.append('file', file);

    try {
        const res = await fetch(`${API_BASE}/soul-harbor/upload`, {
            method: 'POST',
            body: formData
        });

        const data = await res.json();

        if (data.success) {
            alert('上传成功');
            hideAddModal();
            loadContent();
        } else {
            alert(data.message || '上传失败');
        }
    } catch (err) {
        console.error('上传失败:', err);
        alert('网络错误');
    }
}

// 删除内容
async function deleteContent(id) {
    if (!confirm('确定要删除这个内容吗？')) return;

    try {
        const res = await fetch(`${API_BASE}/soul-harbor/${id}`, {
            method: 'DELETE'
        });

        const data = await res.json();

        if (data.success) {
            alert('删除成功');
            loadContent();
        } else {
            alert(data.message || '删除失败');
        }
    } catch (err) {
        console.error('删除失败:', err);
        alert('网络错误');
    }
}

// 事件绑定
document.addEventListener('DOMContentLoaded', function() {
    checkLoginState();

    document.getElementById('closeAddModal').onclick = hideAddModal;
    document.getElementById('cancelAddBtn').onclick = hideAddModal;
    document.getElementById('submitAddBtn').onclick = addContent;
    document.getElementById('uploadBtn').onclick = uploadFile;

    // 点击模态框外部关闭
    document.getElementById('addModal').onclick = function(e) {
        if (e.target === document.getElementById('addModal')) {
            hideAddModal();
        }
    };
});
