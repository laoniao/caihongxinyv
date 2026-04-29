
const express = require('express');
const router = express.Router();
const { getDB } = require('../models/db');

// 创建问卷
router.post('/', async (req, res) => {
  try {
    const db = getDB();
    const { title, questions, scoringFormula, scoreRanges, createdBy } = req.body;

    console.log('创建问卷数据:', { title, questions, scoringFormula, scoreRanges, createdBy });

    // 先插入问卷
    await db.run(
      `INSERT INTO questionnaires (title, questions, scoring_formula, score_ranges, created_by) VALUES (?, ?, ?, ?, ?)`,
      [title, JSON.stringify(questions), scoringFormula, JSON.stringify(scoreRanges), createdBy]
    );

    // 获取刚插入的记录ID
    const lastRecord = await db.get('SELECT last_insert_rowid() as id FROM questionnaires');
    const insertedId = lastRecord ? lastRecord.id : null;

    console.log('插入的问卷ID:', insertedId);

    if (!insertedId) {
      throw new Error('无法获取插入的问卷ID');
    }

    res.json({ success: true, id: insertedId });
  } catch (error) {
    console.error('创建问卷错误:', error);
    res.status(500).json({ success: false, message: '创建问卷失败: ' + error.message });
  }
});

// 获取所有问卷
router.get('/', async (req, res) => {
  try {
    const db = getDB();
    const questionnaires = await db.all('SELECT * FROM questionnaires ORDER BY created_at DESC');

    // 解析JSON字段
    questionnaires.forEach(q => {
      q.questions = JSON.parse(q.questions);
      q.score_ranges = JSON.parse(q.score_ranges);
    });

    res.json(questionnaires);
  } catch (error) {
    console.error('获取问卷列表错误:', error);
    res.status(500).json({ success: false, message: '获取问卷列表失败' });
  }
});

// 获取学生未填写的问卷列表
router.get('/available/:studentId', async (req, res) => {
  try {
    const db = getDB();
    const studentId = req.params.studentId;

    console.log('获取学生未填写的问卷列表，学生ID:', studentId);

    // 获取该学生未填写的问卷
    const questionnaires = await db.all(`
      SELECT q.* FROM questionnaires q
      WHERE q.id NOT IN (
        SELECT qr.questionnaire_id
        FROM questionnaire_responses qr
        WHERE qr.student_id = ?
      )
      ORDER BY q.created_at DESC
    `, [studentId]);

    console.log('找到未填写的问卷数量:', questionnaires.length);

    // 解析JSON字段
    questionnaires.forEach(q => {
      q.questions = JSON.parse(q.questions);
      q.score_ranges = JSON.parse(q.score_ranges);
    });

    res.json(questionnaires);
  } catch (error) {
    console.error('获取学生可用问卷列表错误:', error);
    res.status(500).json({ success: false, message: '获取学生可用问卷列表失败' });
  }
});

// 获取单个问卷回答的详情
router.get('/responses/:responseId/detail', async (req, res) => {
  try {
    const db = getDB();
    const response = await db.get(
      `SELECT qr.*, s.name as student_name, u.user_id as student_account, q.title as questionnaire_title, q.questions as questionnaire_questions
       FROM questionnaire_responses qr
       JOIN students s ON qr.student_id = s.id
       JOIN users u ON u.related_id = s.id AND u.role = 'student'
       JOIN questionnaires q ON qr.questionnaire_id = q.id
       WHERE qr.id = ?`,
      [req.params.responseId]
    );

    if (!response) {
      return res.status(404).json({ success: false, message: '回答记录不存在' });
    }

    // 解析JSON字段
    response.answers = JSON.parse(response.answers);
    response.questionnaire_questions = JSON.parse(response.questionnaire_questions);

    res.json(response);
  } catch (error) {
    console.error('获取问卷回答详情错误:', error);
    res.status(500).json({ success: false, message: '获取问卷回答详情失败' });
  }
});

// 获取单个问卷
router.get('/:id', async (req, res) => {
  try {
    const db = getDB();
    const questionnaire = await db.get('SELECT * FROM questionnaires WHERE id = ?', [req.params.id]);

    if (!questionnaire) {
      return res.status(404).json({ success: false, message: '问卷不存在' });
    }

    // 解析JSON字段
    questionnaire.questions = JSON.parse(questionnaire.questions);
    questionnaire.score_ranges = JSON.parse(questionnaire.score_ranges);

    res.json(questionnaire);
  } catch (error) {
    console.error('获取问卷详情错误:', error);
    res.status(500).json({ success: false, message: '获取问卷详情失败' });
  }
});

// 提交问卷答案
router.post('/:id/submit', async (req, res) => {
  try {
    const db = getDB();
    const { studentId, answers } = req.body;
    const questionnaireId = req.params.id;

    console.log('========================================');
    console.log('提交问卷请求:');
    console.log('questionnaireId:', questionnaireId);
    console.log('studentId:', studentId, '类型:', typeof studentId);
    console.log('answers:', answers);
    console.log('请求体:', JSON.stringify(req.body, null, 2));
    console.log('========================================');

    // 验证studentId是否存在
    const student = await db.get('SELECT * FROM students WHERE id = ?', [studentId]);
    if (!student) {
      console.error('学生不存在:', studentId);
      return res.status(400).json({ success: false, message: '学生不存在' });
    }
    console.log('验证学生信息:', student);

    // 获取问卷信息
    const questionnaire = await db.get('SELECT * FROM questionnaires WHERE id = ?', [questionnaireId]);
    if (!questionnaire) {
      console.error('问卷不存在:', questionnaireId);
      return res.status(404).json({ success: false, message: '问卷不存在' });
    }

    console.log('问卷信息:', questionnaire);

    const questions = JSON.parse(questionnaire.questions);
    const scoringFormula = questionnaire.scoring_formula;
    const scoreRanges = JSON.parse(questionnaire.score_ranges);

    console.log('解析后的数据:', { questions, scoringFormula, scoreRanges });

    // 计算得分
    let totalScore = 0;
    console.log('开始计算得分...');
    questions.forEach((question, index) => {
      console.log(`题目 ${index}:`, question);
      console.log(`选择的答案: ${answers[index]}`);
      
      // 判断题目类型，默认为选择题
      const questionType = question.type || 'choice';
      
      if (questionType === 'fill') {
        // 填空题不计分，或者可以根据需要添加评分逻辑
        console.log(`填空题答案: ${answers[index]}`);
      } else {
        // 选择题计分
        const selectedOption = question.options.find(opt => String(opt.id) === String(answers[index]));
        console.log(`找到的选项:`, selectedOption);
        if (selectedOption) {
          totalScore += selectedOption.score || 0;
          console.log(`当前得分: ${totalScore}`);
        }
      }
    });

    console.log('总分:', totalScore);

    // 根据公式计算最终得分（简单实现，可以根据需要扩展）
    let finalScore = totalScore;
    if (scoringFormula) {
      try {
        // 安全地执行公式（仅支持基本数学运算）
        const safeFormula = scoringFormula
          .replace(/score/g, totalScore)
          .replace(/[^0-9+\-*/().]/g, '');
        console.log('计算公式:', safeFormula);
        finalScore = eval(safeFormula);
        console.log('公式计算结果:', finalScore);
      } catch (e) {
        console.error('公式计算错误:', e);
        finalScore = totalScore;
      }
    }

    // 确定结果
    let result = '';
    for (const range of scoreRanges) {
      console.log(`检查范围: ${range.min} - ${range.max}, 结果: ${range.result}`);
      if (finalScore >= range.min && finalScore <= range.max) {
        result = range.result;
        console.log(`匹配到结果: ${result}`);
        break;
      }
    }

    console.log('最终结果:', { finalScore, result });

    // 检查该学生是否已经提交过此问卷
    const existingResponse = await db.get(
      `SELECT id FROM questionnaire_responses WHERE questionnaire_id = ? AND student_id = ?`,
      [questionnaireId, studentId]
    );
    
    if (existingResponse) {
      console.log('该学生已提交过此问卷，更新答案');
      await db.run(
        `UPDATE questionnaire_responses SET answers = ?, score = ?, result = ? WHERE questionnaire_id = ? AND student_id = ?`,
        [JSON.stringify(answers), finalScore, result, questionnaireId, studentId]
      );
    } else {
      // 保存答案
      console.log('保存答案到数据库...');
      await db.run(
        `INSERT INTO questionnaire_responses (questionnaire_id, student_id, answers, score, result) VALUES (?, ?, ?, ?, ?)`,
        [questionnaireId, studentId, JSON.stringify(answers), finalScore, result]
      );
      console.log('答案保存成功');
    }

    console.log('返回结果:', { success: true, score: finalScore, result });
    res.json({ success: true, score: finalScore, result });
  } catch (error) {
    console.error('提交问卷答案错误:', error);
    console.error('错误堆栈:', error.stack);
    res.status(500).json({ 
      success: false, 
      message: '提交问卷答案失败: ' + error.message,
      details: error.stack
    });
  }
});

// 获取问卷的所有回答
router.get('/:id/responses', async (req, res) => {
  try {
    const db = getDB();
    const questionnaireId = req.params.id;
    console.log('获取问卷回答，问卷ID:', questionnaireId);

    const responses = await db.all(
      `SELECT qr.*, s.name as student_name, u.user_id as student_account 
       FROM questionnaire_responses qr
       JOIN students s ON qr.student_id = s.id
       JOIN users u ON u.related_id = s.id AND u.role = 'student'
       WHERE qr.questionnaire_id = ?
       ORDER BY qr.created_at DESC`,
      [questionnaireId]
    );

    console.log('获取到的问卷回答数量:', responses.length);
    console.log('问卷回答详情:', responses);

    // 解析JSON字段
    responses.forEach(r => {
      r.answers = JSON.parse(r.answers);
    });

    res.json(responses);
  } catch (error) {
    console.error('获取问卷回答错误:', error);
    res.status(500).json({ success: false, message: '获取问卷回答失败' });
  }
});

// 删除问卷
router.delete('/:id', async (req, res) => {
  try {
    const db = getDB();
    await db.run('DELETE FROM questionnaire_responses WHERE questionnaire_id = ?', [req.params.id]);
    await db.run('DELETE FROM questionnaires WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    console.error('删除问卷错误:', error);
    res.status(500).json({ success: false, message: '删除问卷失败' });
  }
});

module.exports = router;
