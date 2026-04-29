const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

let db = null;
let isInitialized = false; // 添加初始化标志

async function initDB() {
  // 如果已经初始化，直接返回数据库实例
  if (db && isInitialized) {
    console.log('[数据库] 数据库已初始化，跳过重复初始化');
    return db;
  }

  console.log('[数据库] 开始初始化数据库...');
  console.log('[数据库] 当前目录:', __dirname);
  const dbPath = path.resolve(__dirname, '../database.sqlite');
  console.log('[数据库] 数据库文件路径:', dbPath);
  db = await open({
    filename: dbPath,
    driver: sqlite3.Database,
    mode: sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role TEXT NOT NULL,
      user_id TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      related_id INTEGER
    );
  `);

  // 检查并迁移students表结构
  const studentsTableInfo = await db.get("SELECT sql FROM sqlite_master WHERE type='table' AND name='students'");
  if (studentsTableInfo && !studentsTableInfo.sql.includes('phq9_score')) {
    console.log('[数据库] 检测到旧版students表，开始迁移...');
    // 备份数据
    const oldStudentsData = await db.all("SELECT * FROM students");
    // 删除旧表
    await db.run("DROP TABLE IF EXISTS students");
    // 创建新表
    await db.exec(`
      CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        attendance_rate REAL DEFAULT 0,
        consumption_frequency_std REAL DEFAULT 0,
        consumption_amount_change REAL DEFAULT 0,
        gpa_volatility REAL DEFAULT 0,
        gpa_trend REAL DEFAULT 0,
        platform_login_frequency REAL DEFAULT 0,
        learning_activity_level REAL DEFAULT 0,
        phq9_score INTEGER,
        gad7_score INTEGER
      );
    `);
    // 恢复数据
    for (const item of oldStudentsData) {
      await db.run(
        "INSERT INTO students (id, name, attendance_rate, consumption_frequency_std, consumption_amount_change, gpa_volatility, gpa_trend, platform_login_frequency, learning_activity_level) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [item.id, item.name, item.attendance_rate, item.consumption_frequency_std, item.consumption_amount_change, item.gpa_volatility, item.gpa_trend, item.platform_login_frequency, item.learning_activity_level]
      );
    }
    console.log('[数据库] students表迁移完成');
  } else {
    // 创建新表（如果不存在）
    await db.exec(`
      CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        attendance_rate REAL DEFAULT 0,
        consumption_frequency_std REAL DEFAULT 0,
        consumption_amount_change REAL DEFAULT 0,
        gpa_volatility REAL DEFAULT 0,
        gpa_trend REAL DEFAULT 0,
        platform_login_frequency REAL DEFAULT 0,
        learning_activity_level REAL DEFAULT 0,
        phq9_score INTEGER,
        gad7_score INTEGER
      );
    `);
  }

  // 检查并迁移announcements表结构
  const tableInfo = await db.get("SELECT sql FROM sqlite_master WHERE type='table' AND name='announcements'");
  if (tableInfo && !tableInfo.sql.includes('image_url')) {
    console.log('[数据库] 检测到旧版announcements表，开始迁移...');
    // 备份数据
    const oldData = await db.all("SELECT * FROM announcements");
    // 删除旧表
    await db.run("DROP TABLE IF EXISTS announcements");
    // 创建新表
    await db.exec(`
      CREATE TABLE IF NOT EXISTS announcements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        type TEXT DEFAULT '校园动态',
        priority INTEGER DEFAULT 0,
        image_url TEXT,
        created_by TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
    // 恢复数据
    for (const item of oldData) {
      await db.run(
        "INSERT INTO announcements (id, title, content, type, priority, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [item.id, item.title, item.content, item.type, item.priority, item.created_by, item.created_at]
      );
    }
    console.log('[数据库] announcements表迁移完成');
  } else {
    // 创建新表（如果不存在）
    await db.exec(`
      CREATE TABLE IF NOT EXISTS announcements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        type TEXT DEFAULT '校园动态',
        priority INTEGER DEFAULT 0,
        image_url TEXT,
        created_by TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
  }

  // 不再自动创建示例学生，只通过CSV导入

  const userCount = await db.get('SELECT COUNT(*) as count FROM users');

  // 创建心灵港湾内容表
  await db.exec(`
    CREATE TABLE IF NOT EXISTS soul_harbor (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      content TEXT NOT NULL,
      url TEXT,
      created_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 创建作品表
  await db.exec(`
    CREATE TABLE IF NOT EXISTS works (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      student_name TEXT NOT NULL,
      description TEXT,
      image_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 创建问卷表
  await db.exec(`
    CREATE TABLE IF NOT EXISTS questionnaires (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      questions TEXT NOT NULL,
      scoring_formula TEXT,
      score_ranges TEXT NOT NULL,
      created_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 创建问卷回答表
  await db.exec(`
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
  `);

  if (userCount.count === 0) {
    await db.exec(`
      INSERT INTO users (role, user_id, password, name, related_id) VALUES
      ('teacher', 'T001', '123', '林知意老师', NULL),
      ('parent', 'P001', '123', '张明', 1);
    `);
  }

  isInitialized = true; // 标记数据库已初始化
  console.log('[数据库] 数据库初始化完成');
  return db;
}

function getDB() {
  if (!db) throw new Error('数据库未初始化');
  return db;
}

module.exports = { initDB, getDB };