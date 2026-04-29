
const sqlite3 = require('sqlite3');
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

console.log('开始添加问卷表...');

// 创建问卷表
db.run(`
  CREATE TABLE IF NOT EXISTS questionnaires (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    questions TEXT NOT NULL,
    scoring_formula TEXT,
    score_ranges TEXT NOT NULL,
    created_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`, (err) => {
  if (err) {
    console.error('创建问卷表失败:', err);
  } else {
    console.log('问卷表创建成功');
  }
});

// 创建问卷回答表
db.run(`
  CREATE TABLE IF NOT EXISTS questionnaire_responses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    questionnaire_id INTEGER NOT NULL,
    student_id INTEGER NOT NULL,
    answers TEXT NOT NULL,
    score REAL,
    result TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (questionnaire_id) REFERENCES questionnaires(id),
    FOREIGN KEY (student_id) REFERENCES students(id)
  );
`, (err) => {
  if (err) {
    console.error('创建问卷回答表失败:', err);
  } else {
    console.log('问卷回答表创建成功');
  }
});

// 检查表是否已存在
db.all("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('questionnaires', 'questionnaire_responses')", [], (err, rows) => {
  if (err) {
    console.error('检查表失败:', err);
  } else {
    console.log('已存在的表:', rows.map(r => r.name));
    if (rows.length === 2) {
      console.log('所有问卷表已创建成功！');
    }
  }

  db.close();
  console.log('数据库连接已关闭');
});
