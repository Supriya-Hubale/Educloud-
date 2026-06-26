import { useState, useEffect } from 'react';
import { teacherAPI, attendanceAPI } from '../../services/api';
import { toast } from 'react-toastify';
import {
  BookOpen,
  Users,
  Eye,
  Calendar,
  Clock,
  UserCheck,
} from 'lucide-react';

const TeacherClasses = () => {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('list'); // 'list', 'details', or 'attendance'

  // Attendance states
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceSubject, setAttendanceSubject] = useState('');
  const [attendancePeriod, setAttendancePeriod] = useState(1);
  const [attendanceRecords, setAttendanceRecords] = useState({}); // studentId -> { status: 'present', remarks: '' }
  const [submittingAttendance, setSubmittingAttendance] = useState(false);

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    try {
      setLoading(true);
      const response = await teacherAPI.getAssignedClasses();
      setClasses(response.data.data);
    } catch (error) {
      console.error('Error fetching classes:', error);
      toast.error('Failed to load classes');
    } finally {
      setLoading(false);
    }
  };

  const fetchClassStudents = async (classId) => {
    try {
      const response = await teacherAPI.getClassStudents(classId);
      setStudents(response.data.data.students);
      setSelectedClass(response.data.data.class);
      setViewMode('details');
    } catch (error) {
      console.error('Error fetching class students:', error);
      toast.error('Failed to load class students');
    }
  };

  const handleBackToList = () => {
    setViewMode('list');
    setSelectedClass(null);
    setStudents([]);
  };

  const handleStartAttendance = () => {
    setAttendanceSubject(selectedClass.subject || 'General');
    setAttendancePeriod(1);
    const initialRecords = {};
    students.forEach(s => {
      initialRecords[s.studentId] = { status: 'present', remarks: '' };
    });
    setAttendanceRecords(initialRecords);
    setViewMode('attendance');
  };

  const handleAttendanceStatusChange = (studentId, status) => {
    setAttendanceRecords(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status
      }
    }));
  };

  const handleAttendanceRemarksChange = (studentId, remarks) => {
    setAttendanceRecords(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        remarks
      }
    }));
  };

  const handleSaveAttendance = async (e) => {
    e.preventDefault();
    try {
      setSubmittingAttendance(true);
      const data = {
        classId: selectedClass.id,
        date: attendanceDate,
        subject: attendanceSubject,
        period: attendancePeriod,
        attendanceData: Object.entries(attendanceRecords).map(([studentId, record]) => ({
          studentId,
          status: record.status,
          remarks: record.remarks
        }))
      };
      await attendanceAPI.markBulkAttendance(data);
      toast.success('Attendance marked successfully');
      setViewMode('details');
    } catch (error) {
      console.error('Error saving attendance:', error);
      toast.error(error.response?.data?.message || 'Failed to save attendance');
    } finally {
      setSubmittingAttendance(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (viewMode === 'attendance' && selectedClass) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <button
            onClick={() => setViewMode('details')}
            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 mb-2"
          >
            ← Cancel
          </button>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white font-sans">
            Mark Attendance: {selectedClass.className}
          </h1>
        </div>

        {/* Form controls */}
        <form onSubmit={handleSaveAttendance} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Date
              </label>
              <input
                type="date"
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                required
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Subject
              </label>
              <input
                type="text"
                value={attendanceSubject}
                onChange={(e) => setAttendanceSubject(e.target.value)}
                required
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Period
              </label>
              <select
                value={attendancePeriod}
                onChange={(e) => setAttendancePeriod(Number(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map(p => (
                  <option key={p} value={p}>Period {p}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Student Table */}
          <div className="overflow-x-auto pt-4">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Roll No
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Student Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Remarks
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {students.map((student) => (
                  <tr key={student.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {student.rollNumber}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      {student.fullName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div className="flex space-x-4">
                        <label className="inline-flex items-center">
                          <input
                            type="radio"
                            name={`status-${student.studentId}`}
                            value="present"
                            checked={attendanceRecords[student.studentId]?.status === 'present'}
                            onChange={() => handleAttendanceStatusChange(student.studentId, 'present')}
                            className="text-blue-600 focus:ring-blue-500 border-gray-300"
                          />
                          <span className="ml-2 text-gray-700 dark:text-gray-300 text-sm">Present</span>
                        </label>
                        <label className="inline-flex items-center">
                          <input
                            type="radio"
                            name={`status-${student.studentId}`}
                            value="absent"
                            checked={attendanceRecords[student.studentId]?.status === 'absent'}
                            onChange={() => handleAttendanceStatusChange(student.studentId, 'absent')}
                            className="text-red-600 focus:ring-red-500 border-gray-300"
                          />
                          <span className="ml-2 text-gray-700 dark:text-gray-300 text-sm">Absent</span>
                        </label>
                        <label className="inline-flex items-center">
                          <input
                            type="radio"
                            name={`status-${student.studentId}`}
                            value="late"
                            checked={attendanceRecords[student.studentId]?.status === 'late'}
                            onChange={() => handleAttendanceStatusChange(student.studentId, 'late')}
                            className="text-yellow-600 focus:ring-yellow-500 border-gray-300"
                          />
                          <span className="ml-2 text-gray-700 dark:text-gray-300 text-sm">Late</span>
                        </label>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <input
                        type="text"
                        placeholder="e.g. excused"
                        value={attendanceRecords[student.studentId]?.remarks || ''}
                        onChange={(e) => handleAttendanceRemarksChange(student.studentId, e.target.value)}
                        className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={() => setViewMode('details')}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingAttendance}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-semibold flex items-center disabled:opacity-50"
            >
              {submittingAttendance && (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              )}
              Submit Attendance
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (viewMode === 'details' && selectedClass) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <button
                onClick={handleBackToList}
                className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 mb-2"
              >
                ← Back to Classes
              </button>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white font-sans">
                {selectedClass.className}
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                {selectedClass.grade} - {selectedClass.section} • {students.length} students
              </p>
            </div>
            <div>
              <button
                onClick={handleStartAttendance}
                className="flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm font-semibold shadow-sm"
              >
                <UserCheck className="h-4 w-4 mr-2" />
                Mark Attendance
              </button>
            </div>
          </div>
        </div>

        {/* Students List */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center font-sans">
              <Users className="h-5 w-5 mr-2" />
              Students ({students.length})
            </h2>
          </div>
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {students.length > 0 ? (
              students.map((student) => (
                <div key={student.id} className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 dark:text-blue-400 font-semibold">
                          {student.fullName.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                          {student.fullName}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Student ID: {student.studentId}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Roll Number: {student.rollNumber}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        student.status === 'active'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                          : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                      }`}>
                        {student.status}
                      </span>
                      <button
                        onClick={() => toast.info('Student details view coming soon')}
                        className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                      >
                        <Eye className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-6 text-center text-gray-500 dark:text-gray-400">
                No students found in this class
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white font-sans">My Classes</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Manage your assigned classes and view student information.
        </p>
      </div>

      {/* Classes Grid */}
      {classes.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {classes.map((cls) => (
            <div
              key={cls.classId._id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow cursor-pointer animate-fade-in"
              onClick={() => fetchClassStudents(cls.classId._id)}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                  <BookOpen className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  {cls.classId.grade} - {cls.classId.section}
                </span>
              </div>

              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                {cls.classId.className}
              </h3>

              <div className="space-y-2 mb-4">
                <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                  <Users className="h-4 w-4 mr-2" />
                  {cls.students?.length || 0} students
                </div>
                <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                  <Calendar className="h-4 w-4 mr-2" />
                  {cls.classId.academicYear || '2024-2025'}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {cls.subject || 'General'}
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    fetchClassStudents(cls.classId._id);
                  }}
                  className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 text-sm font-medium"
                >
                  View Students →
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-12">
          <div className="text-center">
            <BookOpen className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2 font-sans">
              No Classes Assigned
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              You haven't been assigned to any classes yet. Contact your administrator for class assignments.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherClasses;
