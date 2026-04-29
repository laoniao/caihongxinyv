const { getDB } = require('../models/db');

async function login(req, res) {
  const { role, userId, password } = req.body;
  if (!role || !userId || !password) {
    return res.status(400).json({ message: '缺少必要字段' });
  }
  try {
    const db = await getDB();
    const user = await db.get(
      'SELECT * FROM users WHERE role = ? AND user_id = ? AND password = ?',
      [role, userId, password]
    );
    if (!user) {
      return res.status(401).json({ message: '账号或密码错误' });
    }
    console.log('登录用户信息:', user);
    console.log('用户related_id:', user.related_id);
    const userData = {
      id: user.id,
      role: user.role,
      userId: user.user_id,
      name: user.name,
      relatedId: user.related_id
    };
    console.log('返回的用户数据:', userData);
    res.json({
      success: true,
      user: userData
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

// 注册教师账号
async function registerTeacher(req, res) {
  const { id, name, password } = req.body;
  if (!id || !name || !password) {
    return res.status(400).json({ success: false, message: '缺少必要字段' });
  }
  try {
    const db = await getDB();
    // 检查是否已存在
    const existing = await db.get('SELECT * FROM users WHERE user_id = ?', [id]);
    if (existing) {
      return res.status(400).json({ success: false, message: '该工号已存在' });
    }
    // 创建用户
    await db.run(
      'INSERT INTO users (role, user_id, password, name, related_id) VALUES (?, ?, ?, ?, ?)',
      ['teacher', id, password, name, null]
    );
    res.json({ success: true, message: '注册成功' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// 检查教师账号是否存在
async function checkTeacher(req, res) {
  const { id } = req.params;
  try {
    const db = await getDB();
    const user = await db.get('SELECT * FROM users WHERE user_id = ? AND role = ?', [id, 'teacher']);
    res.json({ exists: !!user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

// 注册学生账号
async function registerStudent(req, res) {
  const { id, name, password, relatedId, attendance_rate } = req.body;
  if (!id || !name || !password) {
    return res.status(400).json({ success: false, message: '缺少必要字段' });
  }
  try {
    const db = await getDB();
    // 检查是否已存在
    const existing = await db.get('SELECT * FROM users WHERE user_id = ?', [id]);
    if (existing) {
      return res.status(400).json({ success: false, message: '该学号已存在' });
    }
    // 验证出勤率
    let attendanceRate = 0.8; // 默认80%
    if (attendance_rate !== undefined && attendance_rate !== null) {
      attendanceRate = parseFloat(attendance_rate);
      if (isNaN(attendanceRate) || attendanceRate < 0 || attendanceRate > 1) {
        attendanceRate = 0.8;
      }
    }
    // 先在students表中创建学生记录
    const studentResult = await db.run(
      'INSERT INTO students (name, attendance_rate) VALUES (?, ?)',
      [name, attendanceRate]
    );
    const studentDbId = studentResult.lastID;
    // 创建用户账号
    await db.run(
      'INSERT INTO users (role, user_id, password, name, related_id) VALUES (?, ?, ?, ?, ?)',
      ['student', id, password, name, studentDbId]
    );
    res.json({ success: true, message: '学生账号创建成功', studentId: studentDbId });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// 检查学生账号是否存在
async function checkStudent(req, res) {
  const { id } = req.params;
  try {
    const db = await getDB();
    const user = await db.get('SELECT * FROM users WHERE user_id = ? AND role = ?', [id, 'student']);
    res.json({ exists: !!user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

// 注册家长账号
async function registerParent(req, res) {
  const { id, name, password, relatedId, contact } = req.body;
  if (!id || !name || !password) {
    return res.status(400).json({ success: false, message: '缺少必要字段' });
  }
  try {
    const db = await getDB();
    // 检查是否已存在
    const existing = await db.get('SELECT * FROM users WHERE user_id = ?', [id]);
    if (existing) {
      return res.status(400).json({ success: false, message: '该家长账号已存在' });
    }
    // 创建用户账号，relatedId是关联的学生user_id
    await db.run(
      'INSERT INTO users (role, user_id, password, name, related_id) VALUES (?, ?, ?, ?, ?)',
      ['parent', id, password, name, relatedId]
    );
    res.json({ success: true, message: '家长账号创建成功' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// 检查家长账号是否存在
async function checkParent(req, res) {
  const { id } = req.params;
  try {
    const db = await getDB();
    const user = await db.get('SELECT * FROM users WHERE user_id = ? AND role = ?', [id, 'parent']);
    res.json({ exists: !!user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

// 获取当前用户信息
async function getCurrentUser(req, res) {
  try {
    // 从请求头获取token
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: '未提供认证令牌' });
    }
    
    const token = authHeader.substring(7);
    const db = await getDB();
    
    // 这里简化处理，实际应该验证token并获取用户信息
    // 暂时返回一个默认的管理员用户
    res.json({
      id: 1,
      username: 'admin',
      role: 'admin',
      name: '管理员'
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

// 修改密码
async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: '缺少必要字段' });
  }
  
  if (newPassword.length < 6) {
    return res.status(400).json({ message: '新密码长度不能少于6位' });
  }
  
  try {
    const db = await getDB();
    // 从session或请求中获取当前用户信息
    // 这里假设前端会传递用户ID，实际应用中应该使用session或token
    const userId = req.body.userId || req.headers['x-user-id'];
    
    if (!userId) {
      return res.status(401).json({ message: '未登录或登录已过期' });
    }
    
    // 获取用户信息
    const user = await db.get('SELECT * FROM users WHERE user_id = ?', [userId]);
    
    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }
    
    // 验证当前密码
    if (user.password !== currentPassword) {
      return res.status(401).json({ message: '当前密码错误' });
    }
    
    // 更新密码
    await db.run('UPDATE users SET password = ? WHERE id = ?', [newPassword, user.id]);
    
    res.json({
      success: true,
      message: '密码修改成功'
    });
  } catch (err) {
    console.log('修改密码请求参数:', req.body);
    console.error('修改密码失败:', err);
    res.status(500).json({ message: err.message });
  }
}

module.exports = { 
  login, 
  registerTeacher, 
  checkTeacher, 
  registerStudent, 
  checkStudent,
  registerParent,
  checkParent,
  getCurrentUser,
  changePassword
};
