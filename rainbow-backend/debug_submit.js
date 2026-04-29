const express = require('express');
const app = express();

app.use(express.json());

// 模拟提交问卷的接口
app.post('/api/questionnaires/:id/submit', (req, res) => {
    console.log('========================================');
    console.log('提交问卷请求:');
    console.log('questionnaireId:', req.params.id);
    console.log('请求体:', JSON.stringify(req.body, null, 2));
    console.log('========================================');
    res.json({ success: true, score: 1, result: 'nb' });
});

app.listen(3001, () => {
    console.log('调试服务器运行在 http://localhost:3001');
    console.log('请修改前端代码，将API地址改为 http://localhost:3001');
});
