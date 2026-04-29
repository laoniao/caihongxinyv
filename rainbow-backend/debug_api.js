
const sqlite3 = require('sqlite3');
const db = new sqlite3.Database('database.sqlite');

console.log('模拟API调用：获取问卷20的回答...');

// 获取问卷20的所有回答
db.all(`
  SELECT qr.*, s.name as student_name, u.user_id as student_account
  FROM questionnaire_responses qr
  JOIN students s ON qr.student_id = s.id
  JOIN users u ON u.related_id = s.id AND u.role = 'student'
  WHERE qr.questionnaire_id = 20
  ORDER BY qr.created_at DESC
`, (err, responses) => {
  if (err) {
    console.error('获取问卷回答失败:', err);
    db.close();
    return;
  }

  console.log('\n获取到的问卷回答数量:', responses.length);
  console.log('\n问卷回答详情:');

  responses.forEach((r, idx) => {
    console.log(`\n回答 ${idx + 1}:`);
    console.log('  学生姓名:', r.student_name);
    console.log('  学号:', r.student_account);
    console.log('  得分:', r.score);
    console.log('  结果:', r.result);
    console.log('  原始答案字符串:', r.answers);

    // 解析JSON
    try {
      const answers = JSON.parse(r.answers);
      console.log('  解析后的答案数组:', answers);
      console.log('  答案数组类型:', typeof answers);
      console.log('  答案数组长度:', answers.length);
    } catch (e) {
      console.error('  解析答案失败:', e);
    }
  });

  // 获取问卷20的详细信息
  db.get('SELECT * FROM questionnaires WHERE id = 20', (err, questionnaire) => {
    if (err) {
      console.error('获取问卷失败:', err);
      db.close();
      return;
    }

    console.log('\n\n问卷20的详细信息:');
    console.log('  问卷标题:', questionnaire.title);
    console.log('  原始题目字符串:', questionnaire.questions);

    // 解析JSON
    try {
      const questions = JSON.parse(questionnaire.questions);
      console.log('  解析后的题目数组:', questions);
      console.log('  题目数组类型:', typeof questions);
      console.log('  题目数组长度:', questions.length);

      console.log('\n  题目详情:');
      questions.forEach((q, idx) => {
        console.log(`\n    题目 ${idx + 1}: ${q.text}`);
        console.log(`    题目类型: ${q.type || '未指定'}`);
        console.log('    选项列表:');
        q.options.forEach((opt, optIdx) => {
          console.log(`      选项 ${optIdx + 1}: ID=${opt.id}, 文本=${opt.text}, 得分=${opt.score}`);
        });
      });
    } catch (e) {
      console.error('  解析题目失败:', e);
    }

    db.close();
  });
});
