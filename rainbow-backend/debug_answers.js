
const sqlite3 = require('sqlite3');
const db = new sqlite3.Database('database.sqlite');

console.log('测试答案匹配...');

// 获取问卷20的信息
db.get('SELECT * FROM questionnaires WHERE id = 20', (err, q) => {
  if (err) {
    console.error('获取问卷失败:', err);
    db.close();
    return;
  }

  const questions = JSON.parse(q.questions);

  // 测试学生1的答案
  const answers = ['2-0', '3-1', '4-2'];

  console.log('\n测试答案匹配:');
  questions.forEach((question, idx) => {
    const studentAnswer = answers[idx];
    console.log(`题目 ${idx+1}: ${question.text}`);
    console.log(`学生答案: ${studentAnswer}, 类型: ${typeof studentAnswer}`);
    console.log('选项列表:');

    question.options.forEach(opt => {
      console.log(`  选项ID: ${opt.id}, 类型: ${typeof opt.id}, 文本: ${opt.text}`);
      const match = String(opt.id) === String(studentAnswer);
      console.log(`  与学生答案匹配: ${match}`);
    });

    const selectedOption = question.options.find(opt => String(opt.id) === String(studentAnswer));
    console.log(`匹配到的选项: ${selectedOption ? selectedOption.text : '未找到'}`);
    console.log('---');
  });

  db.close();
});
