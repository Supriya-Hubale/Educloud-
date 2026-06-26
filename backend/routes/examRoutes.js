import express from 'express';
import { createExam, submitExam, getExam, getAllExams, updateExamStatus, startExam, cleanupAbandonedExams, getExamStatusForUser } from '../controllers/examController.js';
import { protect, restrictTo } from '../middlewares/auth.js';

const router = express.Router();

// Get all exams (authenticated users)
router.get('/', protect, getAllExams);

// Create exam (admin/staff/teacher, with Gemini AI questions)
router.post('/', protect, restrictTo('admin', 'staff', 'teacher'), createExam);

// Submit exam attempt (student)
router.post('/:id/submit', protect, restrictTo('student'), submitExam);

// Start exam (student) - changes status from live to ongoing
router.post('/:id/start', protect, restrictTo('student'), startExam);

// Get exam status for user (student)
router.get('/:id/status', protect, restrictTo('student'), getExamStatusForUser);

// Update exam status (admin/teacher)
router.put('/:id/status', protect, restrictTo('admin', 'teacher'), updateExamStatus);

// Cleanup abandoned exams (admin/teacher)
router.post('/cleanup/abandoned', protect, restrictTo('admin', 'teacher'), cleanupAbandonedExams);

// Get exam details (admin sees all, students see own results)
router.get('/:id', protect, getExam);

export default router;
