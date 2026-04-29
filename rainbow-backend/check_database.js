const sqlite3 = require('sqlite3');
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

console.log('检查users表和students表的数据...');

// 查询所有学生用户
db.all('SELECT * FROM users WHERE role = ?', ['student'], (err, users) => {
  if (err) {
    console.error('查询users表失败:', err);
    return;
  }

  console.log('所有学生用户:');
  console.table(users);

  // 查询所有学生记录
  db.all('SELECT * FROM students', (err, students) => {
    if (err) {
      console.error('查询students表失败:', err);
      return;
    }

    console.log('所有学生记录:');
    console.table(students);

    // 检查是否有多个用户指向同一个学生记录
    const relatedIdCount = {};
    users.forEach(user => {
      const relatedId = user.related_id;
      if (!relatedIdCount[relatedId]) {
        relatedIdCount[relatedId] = [];
      }
      relatedIdCount[relatedId].push(user);
    });

    console.log('related_id分组:');
    Object.keys(relatedIdCount).forEach(relatedId => {
      console.log(`related_id ${relatedId}:`, relatedIdCount[relatedId].map(u => u.user_id));
    });

    // 检查是否有多个用户指向同一个学生记录
    Object.keys(relatedIdCount).forEach(relatedId => {
      if (relatedIdCount[relatedId].length > 1) {
        console.warn(`警告: 有${relatedIdCount[relatedId].length}个用户指向同一个学生记录 (related_id=${relatedId}):`);
        relatedIdCount[relatedId].forEach(user => {
          console.warn(`  - ${user.user_id} (${user.name})`);
        });
      }
    });

    db.close();
  });
});
