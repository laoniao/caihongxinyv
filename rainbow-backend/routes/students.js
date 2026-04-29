const express = require('express');
const multer = require('multer');
const router = express.Router();
const upload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});
const {
  getAllStudents,
  getStudentById,
  updateStudent,
  submitScale,
  importCSV,
  exportCSV,
  deleteStudent,
  batchDeleteStudents
} = require('../controllers/studentController');

router.get('/', getAllStudents);
router.get('/export', exportCSV);
router.post('/import', upload.single('file'), importCSV);
router.post('/batch-delete', batchDeleteStudents);
router.get('/:id', getStudentById);
router.put('/:id', updateStudent);
router.delete('/:id', deleteStudent);
router.post('/:id/scale', submitScale);

module.exports = router;