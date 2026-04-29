const { getDB } = require('../models/db');
const path = require('path');
const fs = require('fs');

// 确保上传目录存在
const uploadDir = path.join(__dirname, '../uploads/announcements');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// 设置响应头为UTF-8
function setUTF8Headers(req, res, next) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  next();
}

// 获取所有公告
async function getAllAnnouncements(req, res) {
  try {
    const db = await getDB();
    const announcements = await db.all(`
      SELECT * FROM announcements 
      ORDER BY created_at DESC
    `);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.json(announcements);
  } catch (err) {
    console.error('获取公告列表失败:', err);
    res.status(500).json({ message: err.message });
  }
}

// 获取单个公告
async function getAnnouncementById(req, res) {
  const id = req.params.id;
  try {
    const db = await getDB();
    const announcement = await db.get('SELECT * FROM announcements WHERE id = ?', [id]);
    if (!announcement) {
      return res.status(404).json({ message: '公告不存在' });
    }
    res.json(announcement);
  } catch (err) {
    console.error('获取公告详情失败:', err);
    res.status(500).json({ message: err.message });
  }
}

// 创建公告
async function createAnnouncement(req, res) {
  const { title, content, type, priority, imageUrl } = req.body;

  if (!title || !content) {
    return res.status(400).json({ message: '标题和内容不能为空' });
  }

  try {
    const db = await getDB();
    const result = await db.run(`
      INSERT INTO announcements (title, content, type, priority, image_url, created_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [title, content, type || '校园动态', priority || 0, imageUrl || null, req.body.createdBy || 'admin']);

    res.json({
      success: true,
      message: '公告创建成功',
      id: result.lastID
    });
  } catch (err) {
    console.error('创建公告失败:', err);
    res.status(500).json({ message: err.message });
  }
}

// 更新公告
async function updateAnnouncement(req, res) {
  const id = req.params.id;
  const { title, content, type, priority, imageUrl } = req.body;

  try {
    const db = await getDB();
    await db.run(`
      UPDATE announcements 
      SET title = ?, content = ?, type = ?, priority = ?, image_url = ?
      WHERE id = ?
    `, [title, content, type, priority, imageUrl, id]);

    res.json({
      success: true,
      message: '公告更新成功'
    });
  } catch (err) {
    console.error('更新公告失败:', err);
    res.status(500).json({ message: err.message });
  }
}

// 删除公告
async function deleteAnnouncement(req, res) {
  const id = req.params.id;

  try {
    const db = await getDB();
    await db.run('DELETE FROM announcements WHERE id = ?', [id]);

    res.json({
      success: true,
      message: '公告删除成功'
    });
  } catch (err) {
    console.error('删除公告失败:', err);
    res.status(500).json({ message: err.message });
  }
}

module.exports = {
  getAllAnnouncements,
  getAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement
};
