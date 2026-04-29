// controllers/soulHarborController.js - 心灵港湾控制器
const { getDB } = require('../models/db');

// 获取所有心灵港湾内容
async function getSoulHarborContents(req, res) {
  try {
    const db = getDB();
    const contents = await db.all('SELECT * FROM soul_harbor ORDER BY created_at DESC');
    res.json({ success: true, data: contents });
  } catch (error) {
    console.error('[心灵港湾] 获取内容失败:', error);
    res.status(500).json({ success: false, message: '获取内容失败' });
  }
}

// 添加心灵港湾内容
async function addSoulHarborContent(req, res) {
  try {
    const { title, type, content, url, createdBy } = req.body;
    const db = getDB();

    await db.run(
      'INSERT INTO soul_harbor (title, type, content, url, created_by) VALUES (?, ?, ?, ?, ?)',
      [title, type, content, url, createdBy]
    );

    res.json({ success: true, message: '添加成功' });
  } catch (error) {
    console.error('[心灵港湾] 添加内容失败:', error);
    res.status(500).json({ success: false, message: '添加失败' });
  }
}

// 上传文件到心灵港湾
async function uploadSoulHarborFile(req, res) {
  try {
    console.log('[心灵港湾] 开始上传文件');
    console.log('[心灵港湾] 请求体:', req.body);
    console.log('[心灵港湾] 文件信息:', req.file);

    const { title, type, content, createdBy } = req.body;
    const file = req.file;

    if (!file) {
      console.error('[心灵港湾] 未选择文件');
      return res.status(400).json({ success: false, message: '请选择文件' });
    }

    const db = getDB();

    // 生成文件URL
    const fileUrl = `/uploads/${file.filename}`;
    console.log('[心灵港湾] 文件URL:', fileUrl);
    console.log('[心灵港湾] 文件路径:', file.path);

    await db.run(
      'INSERT INTO soul_harbor (title, type, content, url, created_by) VALUES (?, ?, ?, ?, ?)',
      [title, type, content, fileUrl, createdBy]
    );

    console.log('[心灵港湾] 上传成功');
    res.json({ success: true, message: '上传成功', url: fileUrl });
  } catch (error) {
    console.error('[心灵港湾] 上传文件失败:', error);
    res.status(500).json({ success: false, message: '上传失败' });
  }
}

// 删除心灵港湾内容
async function deleteSoulHarborContent(req, res) {
  try {
    const { id } = req.params;
    const db = getDB();

    await db.run('DELETE FROM soul_harbor WHERE id = ?', [id]);

    res.json({ success: true, message: '删除成功' });
  } catch (error) {
    console.error('[心灵港湾] 删除内容失败:', error);
    res.status(500).json({ success: false, message: '删除失败' });
  }
}

module.exports = {
  getSoulHarborContents,
  addSoulHarborContent,
  uploadSoulHarborFile,
  deleteSoulHarborContent
};
