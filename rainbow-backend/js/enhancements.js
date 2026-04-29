// 增强功能：批量删除和AI聊天
let currentRole = null;


async function batchDeleteStudents() {
    const checkboxes = document.querySelectorAll('.student-checkbox:checked');
    if (checkboxes.length === 0) {
        alert('请选择要删除的学生');
        return;
    }

    if (!confirm(`确定要删除选中的 ${checkboxes.length} 个学生吗？此操作不可恢复。`)) {
        return;
    }

    const ids = Array.from(checkboxes).map(cb => cb.dataset.studentId);

    try {
        const res = await fetch(`${AppConfig.apiBaseUrl}/students/batch-delete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ids })
        });
        const data = await res.json();

        if (data.success) {
            alert(data.message);
            renderTeacher(); // 重新加载教师端
        } else {
            alert('批量删除失败');
        }
    } catch (err) {
        console.error('批量删除错误:', err);
        alert('批量删除失败，请稍后重试');
    }
}


function addBatchDeleteCheckbox() {
    const tableHeader = document.querySelector('.student-table thead tr');
    if (tableHeader && !tableHeader.querySelector('.select-all-checkbox')) {
        const th = document.createElement('th');
        th.innerHTML = '<input type="checkbox" class="select-all-checkbox">';
        tableHeader.insertBefore(th, tableHeader.firstChild);


        document.querySelector('.select-all-checkbox').addEventListener('change', (e) => {
            document.querySelectorAll('.student-checkbox').forEach(cb => {
                cb.checked = e.target.checked;
            });
        });
    }
}


let chatHistory = [];

async function sendChatMessage() {
    const input = document.getElementById('chat-input');
    const message = input.value.trim();
    if (!message) return;


    addChatMessage('user', message);
    input.value = '';

    try {
        const res = await fetch(`${AppConfig.apiBaseUrl}/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message })
        });
        const data = await res.json();

        if (data.success) {

            addChatMessage('ai', data.message);


            chatHistory.push({ role: 'user', content: message });
            chatHistory.push({ role: 'assistant', content: data.message });


            if (chatHistory.length > 10) {
                chatHistory = chatHistory.slice(-10);
            }
        } else {
            addChatMessage('system', '抱歉，AI暂时无法回复，请稍后再试。');
        }
    } catch (err) {
        console.error('聊天错误:', err);
        addChatMessage('system', '网络错误，请检查连接后重试。');
    }
}

function addChatMessage(role, content) {
    const chatContainer = document.getElementById('chatMessages');
    if (!chatContainer) return;

    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message chat-${role}`;

    let icon = '';
    if (role === 'user') icon = '<i class="fas fa-user"></i>';
    else if (role === 'ai') icon = '<i class="fas fa-robot"></i>';
    else icon = '<i class="fas fa-info-circle"></i>';

    messageDiv.innerHTML = `
        <div class="message-header">${icon} ${role === 'user' ? '你' : role === 'ai' ? '心语' : '系统'}</div>
        <div class="message-content">${content}</div>
    `;

    chatContainer.appendChild(messageDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

function openChatModal() {
    const modal = document.getElementById('chatModal');
    if (modal) {
        modal.style.display = 'flex';

        setTimeout(() => {
            document.getElementById('chat-input')?.focus();
        }, 100);
    }
}

function closeChatModal() {
    const modal = document.getElementById('chatModal');
    if (modal) {
        modal.style.display = 'none';
    }
}


function addBatchDeleteButton() {
    const heroButtons = document.querySelector('.hero-buttons');
    if (heroButtons && !document.getElementById('batchDeleteBtn')) {
        const btn = document.createElement('button');
        btn.id = 'batchDeleteBtn';
        btn.className = 'csv-btn btn-danger';
        btn.innerHTML = '<i class="fas fa-trash-alt"></i> 批量删除';
        btn.onclick = batchDeleteStudents;
        heroButtons.appendChild(btn);
    }
}


function addChatButton() {
    const heroButtons = document.querySelector('.hero-buttons');
    if (heroButtons && !document.getElementById('chatBtn')) {
        const btn = document.createElement('button');
        btn.id = 'chatBtn';
        btn.className = 'csv-btn';
        btn.innerHTML = '<i class="fas fa-comments"></i> AI心理陪伴';
        btn.onclick = openChatModal;
        heroButtons.appendChild(btn);
    }
}


function initEnhancements(role) {
    currentRole = role;
    if (currentRole === 'teacher') {
        addBatchDeleteButton();
        addBatchDeleteCheckbox();
    } else if (currentRole === 'student' || currentRole === 'parent') {
        addChatButton();
    }
}


document.addEventListener('DOMContentLoaded', () => {

    document.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && e.target.id === 'chat-input') {
            sendChatMessage();
        }
    });


    window.onclick = (e) => {
        const chatModal = document.getElementById('chatModal');
        if (chatModal && e.target === chatModal) {
            closeChatModal();
        }
    };
});
