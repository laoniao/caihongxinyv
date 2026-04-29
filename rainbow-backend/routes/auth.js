const express = require('express');
const router = express.Router();
const { login, registerTeacher, registerStudent, registerParent, checkTeacher, checkStudent, checkParent, getCurrentUser, changePassword } = require('../controllers/authController');

router.post('/login', login);
router.get('/me', getCurrentUser);
router.post('/change-password', changePassword);


router.post('/teachers/register', registerTeacher);
router.get('/teachers/check/:id', checkTeacher);


router.post('/students/register', registerStudent);
router.get('/students/check/:id', checkStudent);


router.post('/parents/register', registerParent);
router.get('/parents/check/:id', checkParent);

module.exports = router;
