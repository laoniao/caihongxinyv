// routes/chat.js
const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');

// 定义聊天接口，将请求转发给控制器
router.post('/', chatController.handleChat);

module.exports = router;
