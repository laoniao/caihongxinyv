const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const {
  getAllAnnouncements,
  getAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement
} = require('../controllers/announcementController');

// 配置图片上传
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/announcements/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 限制5MB
  },
  fileFilter: function (req, file, cb) {
    // 只允许图片
    if (!file.originalname.match(/\.(jpg|jpeg|png|gif)$/)) {
      return cb(new Error('只允许上传图片文件！'), false);
    }
    cb(null, true);
  }
});

// 教师权限验证中间件
function requireTeacher(req, res, next) {
  // 从session或token中获取用户角色
  // 这里简化处理，实际应用中应该使用session或token验证
  const userRole = req.headers['x-user-role'];

  if (userRole !== 'teacher') {
    return res.status(403).json({ message: '只有教师可以管理公告' });
  }

  next();
}

// 设置UTF-8编码中间件
router.use((req, res, next) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  next();
});

// 获取所有公告（公开访问）
router.get('/', getAllAnnouncements);

// 获取单个公告（公开访问）
router.get('/:id', getAnnouncementById);

// 创建公告（需要教师权限）
router.post('/', requireTeacher, createAnnouncement);

// 更新公告（需要教师权限）
router.put('/:id', requireTeacher, updateAnnouncement);

// 删除公告（需要教师权限）
router.delete('/:id', requireTeacher, deleteAnnouncement);

// 上传公告图片（需要教师权限）
router.post('/upload-image', requireTeacher, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: '没有上传文件' });
  }
  res.json({
    success: true,
    imageUrl: `/uploads/announcements/${req.file.filename}`
  });
});

module.exports = router;
