
require('dotenv').config({ override: true });
const path = require('path');
const express = require('express');
const cors = require('cors');
const { initDB } = require('./models/db');

const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/students');
const chatRoutes = require('./routes/chat');
const announcementRoutes = require('./routes/announcements');
const soulHarborRoutes = require('./routes/soulHarbor');
const worksRoutes = require('./routes/works');
const questionnaireRoutes = require('./routes/questionnaires');

const app = express();
const PORT = process.env.PORT || 3000;


app.use(cors({
    origin: '*',
    credentials: true
}));
app.use(express.json({ limit: '10mb' })); // 增加 JSON 大小限制，防止大文件上传报错
app.use(express.urlencoded({ extended: true, limit: '10mb' }));


app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'home.html'));
});


app.use('/api', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/soul-harbor', soulHarborRoutes);
app.use('/api/works', worksRoutes);
app.use('/api/questionnaires', questionnaireRoutes);


app.use(express.static(__dirname));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));


app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: '服务运行正常' });
});


app.use((err, req, res, next) => {
  console.error(err.stack);
  const isProduction = process.env.NODE_ENV === 'production';
  res.status(500).json({ 
    message: '服务器内部错误', 
    error: isProduction ? undefined : err.message 
  });
});


const startServer = async () => {
  try {
    console.log('[启动] 开始初始化数据库...');
    await initDB();
    console.log('[启动] 数据库初始化成功');
    
    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`[启动] 🌈 彩虹心屿后端已启动，端口：${PORT}`);
      console.log(`[启动] 💬 AI心理医生"心语"已就绪`);
      console.log(`[启动] 🏠 首页地址: http://localhost:${PORT}`);
      console.log(`[启动] 🔐 三端登录地址: http://localhost:${PORT}/index.html`);
    });


    const gracefulShutdown = (signal) => {
      console.log(`\n[关闭] 收到信号 ${signal}，正在关闭服务器...`);
      server.close(() => {
        console.log('[关闭] HTTP 服务器已关闭');
        process.exit(0);
      });
      setTimeout(() => {
        console.error('[关闭] 未能优雅关闭，强制退出');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', gracefulShutdown);
    process.on('SIGINT', gracefulShutdown);

  } catch (err) {
    console.error('[错误] 启动失败:', err);
    process.exit(1);
  }
};

startServer();


