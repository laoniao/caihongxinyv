
// routes/works.js - 作品管理路由
const express = require('express');
const router = express.Router();
const worksController = require('../controllers/worksController');

// 获取所有作品
router.get('/', worksController.getWorks);

// 添加作品
router.post('/', worksController.addWork);

// 删除作品
router.delete('/:id', worksController.deleteWork);

module.exports = router;
