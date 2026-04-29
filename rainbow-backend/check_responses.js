const sqlite3 = require('sqlite3');
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

console.log('检查questionnaire_responses表的数据...');

// 查询所有问卷回答
db.all('SELECT * FROM questionnaire_responses', (err, responses) => {
  if (err) {
    console.error('查询questionnaire_responses表失败:', err);
    return;
  }

  console.log('所有问卷回答:');
  console.table(responses);

  // 统计每个学生提交的问卷数量
  const studentCount = {};
  responses.forEach(r => {
    const studentId = r.student_id;
    if (!studentCount[studentId]) {
      studentCount[studentId] = 0;
    }
    studentCount[studentId]++;
  });

  console.log('每个学生提交的问卷数量:');
  Object.keys(studentCount).forEach(studentId => {
    console.log(`student_id ${studentId}: ${studentCount[studentId]} 份`);
  });

  db.close();
});
