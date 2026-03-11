import { useState, useEffect } from 'react';
import { recordService } from '../services';
import { useForm } from '../hooks';
import { useAuth } from '../context/AuthContext';

const RecordsPage = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 15;
  
  // Staff/Admin can only VIEW patient records, not approve them
  // Approvals happen in specific modules (consultations, prescriptions, events)
  const isStaffOrAdmin = user?.role === 'staff' || user?.role === 'admin' || user?.role === 'super_admin';

  const form = useForm(
    {
      record_type: '',
      title: '',
      description: '',
      rhu_assigned: 'RHU1',
    },
    async (values) => {
      try {
        if (editingId) {
          await recordService.update(editingId, values);
        } else {
          await recordService.create(values);
        }
        form.resetForm();
        setShowModal(false);
        setEditingId(null);
        fetchRecords();
      } catch (error) {
        console.error('Failed to save record:', error);
      }
    }
  );

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        per_page: itemsPerPage,
        search: searchTerm
      };
      const response = await recordService.getAll(params);
      setRecords(response.records?.data || response.records || []);
      setTotalPages(response.records?.last_page || 1);
    } catch (error) {
      console.error('Failed to fetch records:', error);
    } finally {
      setLoading(false);
    }
  };

  // No approval/edit/delete workflow - records are read-only
  // Actual data management happens in specific modules (consultations, prescriptions)

  useEffect(() => {
    fetchRecords();
  }, [currentPage, searchTerm]);

  return (
    <div className="p-4">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Patient Records</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {isStaffOrAdmin ? 'View registered patient records' : 'Your medical records'}
        </p>
      </div>

      {/* Search Bar */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 mb-6">
        <input
          type="text"
          placeholder="Search by title, type, or RHU..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
        />
      </div>

      {loading ? (
        <div className="text-center py-6 text-sm">Loading...</div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700 border-b">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Title</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Type</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Date</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">RHU</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <tr key={record.id} className="border-b hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-4 py-2 text-sm text-gray-900 dark:text-white">{record.title}</td>
                  <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-300">{record.record_type}</td>
                  <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-300">
                    {new Date(record.created_at || Date.now()).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-300">{record.rhu_assigned}</td>
                  <td className="px-4 py-2 text-sm space-x-2">
                    <button
                      onClick={() => alert('View full record details (to be implemented)')}
                      className="text-emerald-500 hover:underline"
                    >
                      View Details
                    </button>
                    {isStaffOrAdmin && (
                      <button
                        onClick={() => alert('Download record (to be implemented)')}
                        className="text-blue-500 hover:underline"
                      >
                        Download
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between">
          <button
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-sm text-gray-700 dark:text-gray-300">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default RecordsPage;
