const { getDB } = require('../models/db');
const { calculateTotalRiskScore, getRiskLevel, identifyConcerns } = require('../utils/riskCalculator');
const csv = require('csv-parser');
const fs = require('fs');
const Papa = require('papaparse');

async function getAllStudents(req, res) {
  try {
    const db = await getDB();
    const students = await db.all('SELECT * FROM students');

    // 获取所有学生和家长的账号信息
    const users = await db.all('SELECT * FROM users WHERE role IN (?, ?)', ['student', 'parent']);

    // 附加风险信息和账号信息
    const enriched = students.map(s => {
      try {
        // 查找学生账号
        const studentUser = users.find(u => u.role === 'student' && u.related_id === s.id);
        // 查找家长账号
        const parentUser = users.find(u => u.role === 'parent' && u.related_id === s.id);

        return {
          ...s,
          riskScore: calculateTotalRiskScore(s),
          riskLevel: getRiskLevel(calculateTotalRiskScore(s)),
          concerns: identifyConcerns(s),
          studentAccount: studentUser ? { userId: studentUser.user_id, password: studentUser.password } : null,
          parentAccount: parentUser ? { userId: parentUser.user_id, password: parentUser.password } : null
        };
      } catch (calcErr) {
        console.error('计算学生风险分数失败:', s.id, calcErr);
        return {
          ...s,
          riskScore: 0,
          riskLevel: '未知',
          concerns: [],
          studentAccount: null,
          parentAccount: null
        };
      }
    });
    res.json(enriched);
  } catch (err) {
    console.error('获取学生列表失败:', err);
    res.status(500).json({ message: err.message });
  }
}

async function getStudentById(req, res) {
  const id = req.params.id;
  try {
    const db = await getDB();
    const student = await db.get('SELECT * FROM students WHERE id = ?', id);
    if (!student) return res.status(404).json({ message: '学生不存在' });

    try {
      const enriched = {
        ...student,
        riskScore: calculateTotalRiskScore(student),
        riskLevel: getRiskLevel(calculateTotalRiskScore(student)),
        concerns: identifyConcerns(student)
      };
      res.json(enriched);
    } catch (calcErr) {
      console.error('计算学生风险分数失败:', id, calcErr);
      res.json({
        ...student,
        riskScore: 0,
        riskLevel: '未知',
        concerns: []
      });
    }
  } catch (err) {
    console.error('获取学生详情失败:', id, err);
    res.status(500).json({ message: err.message });
  }
}

async function updateStudent(req, res) {
  const id = req.params.id;
  const updates = req.body;
  try {
    const db = await getDB();
    const allowedFields = ['attendance_rate', 'consumption_frequency_std', 'consumption_amount_change', 'gpa_volatility', 'gpa_trend', 'platform_login_frequency', 'learning_activity_level'];
    const setClause = [];
    const values = [];
    for (let field of allowedFields) {
      if (updates[field] !== undefined) {
        setClause.push(`${field} = ?`);
        values.push(updates[field]);
      }
    }
    if (setClause.length === 0) return res.status(400).json({ message: '无有效更新字段' });
    values.push(id);
    await db.run(`UPDATE students SET ${setClause.join(', ')} WHERE id = ?`, values);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function submitScale(req, res) {
  const id = req.params.id;
  const { phq9_score, gad7_score } = req.body;
  console.log('submitScale called with id:', id, 'phq9_score:', phq9_score, 'gad7_score:', gad7_score);

  if (phq9_score === undefined || gad7_score === undefined) {
    console.log('Missing phq9_score or gad7_score');
    return res.status(400).json({ message: '缺少phq9_score或gad7_score' });
  }

  try {
    const db = await getDB();
    console.log('Updating student with id:', id);
    await db.run('UPDATE students SET phq9_score = ?, gad7_score = ? WHERE id = ?', [phq9_score, gad7_score, id]);

    // 验证更新是否成功
    const updatedStudent = await db.get('SELECT * FROM students WHERE id = ?', [id]);
    console.log('Updated student:', updatedStudent);

    res.json({ success: true });
  } catch (err) {
    console.error('submitScale error:', err);
    res.status(500).json({ message: err.message });
  }
}

async function importCSV(req, res) {
  console.log('importCSV called');
  console.log('req.file:', req.file);
  if (!req.file) {
    console.log('No file uploaded');
    return res.status(400).json({ message: '未上传文件' });
  }

  try {
    const results = [];

    await new Promise((resolve, reject) => {
      fs.createReadStream(req.file.path)
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', resolve)
        .on('error', reject);
    });

    console.log('CSV parsed, results:', results.length);

    const db = await getDB();

    for (let row of results) {
      // 插入或更新学生信息
      const studentId = row.student_id ? parseInt(row.student_id) : null;
      await db.run(`
        INSERT OR REPLACE INTO students (id, name, attendance_rate, consumption_frequency_std, consumption_amount_change, gpa_volatility, gpa_trend, platform_login_frequency, learning_activity_level, phq9_score, gad7_score)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        studentId,
        row.name,
        parseFloat(row.attendance_rate) || 0,
        parseFloat(row.consumption_frequency_std) || 0,
        parseFloat(row.consumption_amount_change) || 0,
        parseFloat(row.gpa_volatility) || 0,
        parseFloat(row.gpa_trend) || 0,
        parseFloat(row.platform_login_frequency) || 0,
        parseFloat(row.learning_activity_level) || 0,
        row.phq9_score ? parseInt(row.phq9_score) : null,
        row.gad7_score ? parseInt(row.gad7_score) : null
      ]);

      // 为学生创建账号（如果不存在）
      if (studentId) {
        // 默认密码
        const defaultPassword = '123456';

        // 检查是否已存在该学生的账号
        const existingUser = await db.get('SELECT * FROM users WHERE role = ? AND related_id = ?', ['student', studentId]);

        if (!existingUser) {
          // 生成学生账号ID（S+学生ID）
          const studentUserId = `S${String(studentId).padStart(3, '0')}`;

          await db.run(`
            INSERT INTO users (role, user_id, password, name, related_id)
            VALUES (?, ?, ?, ?, ?)
          `, [
            'student',
            studentUserId,
            defaultPassword,
            row.name,
            studentId
          ]);
        }

        // 检查是否已存在该学生的家长账号
        const existingParentUser = await db.get('SELECT * FROM users WHERE role = ? AND related_id = ?', ['parent', studentId]);

        if (!existingParentUser) {
          // 生成家长账号ID（P+学生ID）
          const parentUserId = `P${String(studentId).padStart(3, '0')}`;

          await db.run(`
            INSERT INTO users (role, user_id, password, name, related_id)
            VALUES (?, ?, ?, ?, ?)
          `, [
            'parent',
            parentUserId,
            defaultPassword,
            `${row.name}家长`,
            studentId
          ]);
        }
      }
    }

    fs.unlinkSync(req.file.path);
    console.log('Import successful, count:', results.length);
    res.json({ success: true, count: results.length });
  } catch (err) {
    console.error('Import error:', err);
    // 删除上传的文件（如果存在）
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkErr) {
        console.error('Failed to delete uploaded file:', unlinkErr);
      }
    }
    res.status(500).json({ message: err.message });
  }
}

async function exportCSV(req, res) {
  try {
    const db = await getDB();
    const students = await db.all('SELECT * FROM students');
    const csvData = Papa.unparse(students);
    res.header('Content-Type', 'text/csv');
    res.attachment('students.csv');
    res.send(csvData);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function deleteStudent(req, res) {
  const id = req.params.id;
  try {
    const db = await getDB();
    // 先获取学生信息
    const student = await db.get('SELECT * FROM students WHERE id = ?', [id]);
    if (!student) {
      return res.status(404).json({ message: '学生不存在' });
    }

    // 删除学生账号（通过related_id关联）
    await db.run('DELETE FROM users WHERE role = ? AND related_id = ?', ['student', id]);

    // 删除关联的家长账号
    await db.run('DELETE FROM users WHERE role = ? AND related_id = ?', ['parent', id]);

    // 删除学生记录
    await db.run('DELETE FROM students WHERE id = ?', [id]);

    res.json({ success: true, message: '删除成功' });
  } catch (err) {
    console.error('删除学生失败:', err);
    res.status(500).json({ message: err.message });
  }
}

async function batchDeleteStudents(req, res) {
  const { ids } = req.body;
  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ message: '请提供要删除的学生ID列表' });
  }

  try {
    const db = await getDB();
    let successCount = 0;
    let failCount = 0;
    const errors = [];

    for (const id of ids) {
      try {
        // 先获取学生信息
        const student = await db.get('SELECT * FROM students WHERE id = ?', [id]);
        if (!student) {
          failCount++;
          errors.push(`ID ${id}: 学生不存在`);
          continue;
        }

        // 删除学生账号
        await db.run('DELETE FROM users WHERE role = ? AND related_id = ?', ['student', id]);

        // 删除关联的家长账号
        await db.run('DELETE FROM users WHERE role = ? AND related_id = ?', ['parent', id]);

        // 删除学生记录
        await db.run('DELETE FROM students WHERE id = ?', [id]);

        successCount++;
      } catch (err) {
        failCount++;
        errors.push(`ID ${id}: ${err.message}`);
      }
    }

    res.json({
      success: true,
      message: `批量删除完成：成功 ${successCount} 个，失败 ${failCount} 个`,
      successCount,
      failCount,
      errors: errors.slice(0, 10) // 只返回前10个错误
    });
  } catch (err) {
    console.error('批量删除学生失败:', err);
    res.status(500).json({ message: err.message });
  }
}

module.exports = {
  getAllStudents,
  getStudentById,
  updateStudent,
  submitScale,
  importCSV,
  exportCSV,
  deleteStudent,
  batchDeleteStudents
};
