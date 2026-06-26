import express from 'express';
import { createTimetable, updateTimetable, getTimetable, getAllTimetables, deleteTimetable } from '../controllers/timetableController.js';
import { protect, restrictTo } from '../middlewares/auth.js';

const router = express.Router();

// Get all timetables (accessible to all roles)
router.get('/', protect, getAllTimetables);

// Create timetable (admin/staff/teacher, with optional AI suggestions)
router.post('/', protect, restrictTo('admin', 'staff', 'teacher'), createTimetable);

// Get specific timetable (accessible to all roles)
router.get('/:id', protect, getTimetable);

// Update timetable (admin/staff/teacher)
router.put('/:id', protect, restrictTo('admin', 'staff', 'teacher'), updateTimetable);

// Delete timetable (admin/staff/teacher)
router.delete('/:id', protect, restrictTo('admin', 'staff', 'teacher'), deleteTimetable);

export default router;
