// routes/soulHarbor.js - 心灵港湾路由
const express = require('express');
const router = express.Router();
const soulHarborController = require('../controllers/soulHarborController');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 配置文件上传
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

// 获取所有心灵港湾内容
router.get('/', soulHarborController.getSoulHarborContents);

// 添加心灵港湾内容
router.post('/', soulHarborController.addSoulHarborContent);

// 上传文件到心灵港湾
router.post('/upload', upload.single('file'), soulHarborController.uploadSoulHarborFile);

// 删除心灵港湾内容
router.delete('/:id', soulHarborController.deleteSoulHarborContent);

module.exports = router;
