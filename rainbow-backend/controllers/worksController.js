
// controllers/worksController.js - 作品管理控制器
const { getDB } = require('../models/db');

// 获取所有作品
async function getWorks(req, res) {
  try {
    const db = getDB();
    const works = await db.all('SELECT * FROM works ORDER BY created_at DESC');
    res.json({ success: true, data: works });
  } catch (error) {
    console.error('[作品管理] 获取作品失败:', error);
    res.status(500).json({ success: false, message: '获取作品失败' });
  }
}

// 添加作品
async function addWork(req, res) {
  try {
    const { title, studentName, description, imageUrl } = req.body;
    const db = getDB();

    await db.run(
      'INSERT INTO works (title, student_name, description, image_url) VALUES (?, ?, ?, ?)',
      [title, studentName, description, imageUrl]
    );

    res.json({ success: true, message: '添加成功' });
  } catch (error) {
    console.error('[作品管理] 添加作品失败:', error);
    res.status(500).json({ success: false, message: '添加失败' });
  }
}

// 删除作品
async function deleteWork(req, res) {
  try {
    const { id } = req.params;
    const db = getDB();

    await db.run('DELETE FROM works WHERE id = ?', [id]);

    res.json({ success: true, message: '删除成功' });
  } catch (error) {
    console.error('[作品管理] 删除作品失败:', error);
    res.status(500).json({ success: false, message: '删除失败' });
  }
}

module.exports = {
  getWorks,
  addWork,
  deleteWork
};
