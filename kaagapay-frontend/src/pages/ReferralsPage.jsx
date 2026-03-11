import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { referralService } from '../services';

const ReferralsPage = () => {
  const { user } = useAuth();
  const [referrals, setReferrals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statistics, setStatistics] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedReferral, setSelectedReferral] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    status: '',
    priority: '',
    rhu: user?.rhu_assigned || '',
    date_from: '',
    date_to: '',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [editMode, setEditMode] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const referralTypes = [
    'Outpatient Consultation',
    'Emergency',
    'Admission',
    'Diagnostic Services',
    'Specialty Consultation',
    'Surgery',
    'Rehabilitation',
    'Maternal/OB-GYN',
    'Pediatric',
    'Mental Health',
    'Other'
  ];

  const referringFacilities = [
    'RHU 1 Malasiqui',
    'RHU 2 Malasiqui',
    'Barangay Health Station',
  ];

  const receivingFacilities = [
    'Region I Medical Center',
    'Pangasinan Provincial Hospital',
    'Eastern Pangasinan District Hospital',
    'Vicente S. Mesa Memorial Hospital',
    'Private Hospital',
    'Other Government Hospital',
    'Specialist Clinic',
  ];

  const priorityLevels = ['routine', 'urgent', 'emergency'];

  const [formData, setFormData] = useState({
    patient_name: '',
    patient_id: '',
    date_of_birth: '',
    address: '',
    contact_number: '',
    referral_date: new Date().toISOString().split('T')[0],
    referral_time: new Date().toTimeString().slice(0, 5),
    referring_facility: user?.rhu_assigned === 'RHU1' ? 'RHU 1 Malasiqui' : 'RHU 2 Malasiqui',
    referring_physician: user?.name || '',
    receiving_facility: '',
    receiving_department: '',
    referral_type: '',
    priority: 'routine',
    chief_complaint: '',
    diagnosis: '',
    clinical_history: '',
    physical_examination: '',
    vital_signs: '',
    laboratory_results: '',
    medications_given: '',
    treatment_rendered: '',
    reason_for_referral: '',
    accompanying_person: '',
    relation_to_patient: '',
    special_instructions: '',
    status: 'pending',
    rhu_assigned: user?.rhu_assigned || 'RHU1',
  });

  const isStaffOrAdmin = ['staff', 'admin', 'super_admin'].includes(user?.role);
  const isAdmin = ['admin', 'super_admin'].includes(user?.role);

  const fetchReferrals = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        per_page: 15,
        search: searchTerm || undefined,
        ...filters,
      };

      const response = await referralService.getAll(params);
      setReferrals(response.data?.data?.data || response.data?.data || []);
      setTotalPages(response.data?.data?.last_page || 1);
    } catch (error) {
      console.error('Failed to fetch referrals:', error);
      setError('Failed to load referrals');
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm, filters]);

  const fetchStatistics = useCallback(async () => {
    try {
      const response = await referralService.getStatistics({ rhu: filters.rhu });
      setStatistics(response.data?.data || null);
    } catch (error) {
      console.error('Failed to fetch statistics:', error);
    }
  }, [filters.rhu]);

  useEffect(() => {
    if (isStaffOrAdmin) {
      fetchReferrals();
      fetchStatistics();
    }
  }, [fetchReferrals, fetchStatistics, isStaffOrAdmin]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
    setCurrentPage(1);
  };

  const resetForm = () => {
    setFormData({
      patient_name: '',
      patient_id: '',
      date_of_birth: '',
      address: '',
      contact_number: '',
      referral_date: new Date().toISOString().split('T')[0],
      referral_time: new Date().toTimeString().slice(0, 5),
      referring_facility: user?.rhu_assigned === 'RHU1' ? 'RHU 1 Malasiqui' : 'RHU 2 Malasiqui',
      referring_physician: user?.name || '',
      receiving_facility: '',
      receiving_department: '',
      referral_type: '',
      priority: 'routine',
      chief_complaint: '',
      diagnosis: '',
      clinical_history: '',
      physical_examination: '',
      vital_signs: '',
      laboratory_results: '',
      medications_given: '',
      treatment_rendered: '',
      reason_for_referral: '',
      accompanying_person: '',
      relation_to_patient: '',
      special_instructions: '',
      status: 'pending',
      rhu_assigned: user?.rhu_assigned || 'RHU1',
    });
    setEditMode(false);
    setSelectedReferral(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (editMode && selectedReferral) {
        await referralService.update(selectedReferral.id, formData);
        setSuccess('Referral updated successfully');
      } else {
        await referralService.create(formData);
        setSuccess('Referral created successfully');
      }
      setShowModal(false);
      resetForm();
      fetchReferrals();
      fetchStatistics();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to save referral');
    }
  };

  const handleEdit = (referral) => {
    setSelectedReferral(referral);
    setFormData({
      patient_name: referral.patient_name || '',
      patient_id: referral.patient_id || '',
      date_of_birth: referral.date_of_birth || '',
      address: referral.address || '',
      contact_number: referral.contact_number || '',
      referral_date: referral.referral_date || '',
      referral_time: referral.referral_time || '',
      referring_facility: referral.referring_facility || '',
      referring_physician: referral.referring_physician || '',
      receiving_facility: referral.receiving_facility || '',
      receiving_department: referral.receiving_department || '',
      referral_type: referral.referral_type || '',
      priority: referral.priority || 'routine',
      chief_complaint: referral.chief_complaint || '',
      diagnosis: referral.diagnosis || '',
      clinical_history: referral.clinical_history || '',
      physical_examination: referral.physical_examination || '',
      vital_signs: referral.vital_signs || '',
      laboratory_results: referral.laboratory_results || '',
      medications_given: referral.medications_given || '',
      treatment_rendered: referral.treatment_rendered || '',
      reason_for_referral: referral.reason_for_referral || '',
      accompanying_person: referral.accompanying_person || '',
      relation_to_patient: referral.relation_to_patient || '',
      special_instructions: referral.special_instructions || '',
      status: referral.status || 'pending',
      rhu_assigned: referral.rhu_assigned || user?.rhu_assigned || 'RHU1',
    });
    setEditMode(true);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this referral?')) return;
    
    try {
      await referralService.delete(id);
      setSuccess('Referral deleted successfully');
      fetchReferrals();
      fetchStatistics();
    } catch (error) {
      setError('Failed to delete referral');
    }
  };

  const handleUpdateStatus = async (id, newStatus) => {
    try {
      await referralService.updateStatus(id, { status: newStatus });
      setSuccess(`Referral ${newStatus} successfully`);
      fetchReferrals();
      fetchStatistics();
    } catch (error) {
      setError('Failed to update status');
    }
  };

  const handleApprove = async (id) => {
    try {
      await referralService.approve(id);
      setSuccess('Referral approved successfully');
      fetchReferrals();
      fetchStatistics();
    } catch (error) {
      setError('Failed to approve referral');
    }
  };

  const handleDownloadPdf = async (id) => {
    try {
      const response = await referralService.downloadPdf(id);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `referral_${id}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      setError('Failed to download PDF');
    }
  };

  const handleViewDetails = (referral) => {
    setSelectedReferral(referral);
    setShowDetailsModal(true);
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'emergency': return 'bg-red-100 text-red-800';
      case 'urgent': return 'bg-yellow-100 text-yellow-800';
      case 'routine': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'approved': return 'bg-blue-100 text-blue-800';
      case 'transferred': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (!isStaffOrAdmin) {
    return (
      <div className="p-6">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-800">You don't have permission to access this page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Referrals</h1>
          <p className="text-gray-500 mt-1">Patient referral management to other facilities</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Referral
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-green-800">{success}</p>
        </div>
      )}

      {/* Statistics Cards */}
      {statistics && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-100 rounded-lg">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Referrals</p>
                <p className="text-2xl font-bold text-gray-900">{statistics.total || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-yellow-100 rounded-lg">
                <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{statistics.pending || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-green-100 rounded-lg">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Completed</p>
                <p className="text-2xl font-bold text-green-600">{statistics.completed || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-red-100 rounded-lg">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Emergency</p>
                <p className="text-2xl font-bold text-red-600">{statistics.emergency || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-purple-100 rounded-lg">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">This Month</p>
                <p className="text-2xl font-bold text-purple-600">{statistics.this_month || 0}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <input
              type="text"
              placeholder="Search patient..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <select
              name="status"
              value={filters.status}
              onChange={handleFilterChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="transferred">Transferred</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <select
              name="priority"
              value={filters.priority}
              onChange={handleFilterChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Priority</option>
              <option value="routine">Routine</option>
              <option value="urgent">Urgent</option>
              <option value="emergency">Emergency</option>
            </select>
          </div>
          <div>
            <select
              name="rhu"
              value={filters.rhu}
              onChange={handleFilterChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All RHU</option>
              <option value="RHU1">RHU 1</option>
              <option value="RHU2">RHU 2</option>
            </select>
          </div>
          <div>
            <input
              type="date"
              name="date_from"
              value={filters.date_from}
              onChange={handleFilterChange}
              placeholder="From date"
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Patient</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Receiving Facility</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                    </div>
                  </td>
                </tr>
              ) : referrals.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-gray-500">
                    No referrals found
                  </td>
                </tr>
              ) : (
                referrals.map((referral) => (
                  <tr key={referral.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{referral.patient_name}</div>
                      <div className="text-sm text-gray-500">{referral.contact_number}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {referral.referral_type}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      <div>{referral.receiving_facility}</div>
                      {referral.receiving_department && (
                        <div className="text-xs text-gray-400">{referral.receiving_department}</div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(referral.priority)}`}>
                        {referral.priority}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(referral.status)}`}>
                        {referral.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {referral.referral_date}
                    </td>
                    <td className="px-6 py-4 text-right space-x-1">
                      <button
                        onClick={() => handleViewDetails(referral)}
                        className="text-blue-600 hover:text-blue-800"
                        title="View Details"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>
                      {referral.status === 'pending' && isAdmin && (
                        <button
                          onClick={() => handleApprove(referral.id)}
                          className="text-green-600 hover:text-green-800"
                          title="Approve"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </button>
                      )}
                      <button
                        onClick={() => handleDownloadPdf(referral.id)}
                        className="text-purple-600 hover:text-purple-800"
                        title="Download PDF"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleEdit(referral)}
                        className="text-yellow-600 hover:text-yellow-800"
                        title="Edit"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleDelete(referral.id)}
                        className="text-red-600 hover:text-red-800"
                        title="Delete"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              Previous
            </button>
            <span className="text-sm text-gray-600">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="fixed inset-0 bg-black/50" onClick={() => setShowModal(false)} />
            <div className="relative bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
                <h3 className="text-lg font-semibold text-gray-900">
                  {editMode ? 'Edit Referral' : 'New Referral'}
                </h3>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                {/* Patient Information */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 mb-4">Patient Information</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Patient Name *</label>
                      <input type="text" name="patient_name" value={formData.patient_name} onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
                      <input type="date" name="date_of_birth" value={formData.date_of_birth} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Contact Number</label>
                      <input type="text" name="contact_number" value={formData.contact_number} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                    <div className="md:col-span-3">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                      <input type="text" name="address" value={formData.address} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                  </div>
                </div>

                {/* Referral Details */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 mb-4">Referral Details</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                      <input type="date" name="referral_date" value={formData.referral_date} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Time</label>
                      <input type="time" name="referral_time" value={formData.referral_time} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Priority *</label>
                      <select name="priority" value={formData.priority} onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-200 rounded-lg">
                        {priorityLevels.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Referral Type *</label>
                      <select name="referral_type" value={formData.referral_type} onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-200 rounded-lg">
                        <option value="">Select Type</option>
                        {referralTypes.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Receiving Facility *</label>
                      <select name="receiving_facility" value={formData.receiving_facility} onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-200 rounded-lg">
                        <option value="">Select Facility</option>
                        {receivingFacilities.map(f => <option key={f} value={f}>{f}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                      <input type="text" name="receiving_department" value={formData.receiving_department} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                  </div>
                </div>

                {/* Clinical Information */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 mb-4">Clinical Information</h4>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Chief Complaint *</label>
                      <textarea name="chief_complaint" value={formData.chief_complaint} onChange={handleInputChange} required rows={2} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Diagnosis</label>
                      <input type="text" name="diagnosis" value={formData.diagnosis} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Reason for Referral *</label>
                      <textarea name="reason_for_referral" value={formData.reason_for_referral} onChange={handleInputChange} required rows={2} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Treatment Rendered</label>
                        <textarea name="treatment_rendered" value={formData.treatment_rendered} onChange={handleInputChange} rows={2} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Medications Given</label>
                        <textarea name="medications_given" value={formData.medications_given} onChange={handleInputChange} rows={2} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Accompanying Person */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 mb-4">Accompanying Person</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                      <input type="text" name="accompanying_person" value={formData.accompanying_person} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Relation to Patient</label>
                      <input type="text" name="relation_to_patient" value={formData.relation_to_patient} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                  <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">{editMode ? 'Update' : 'Create Referral'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {showDetailsModal && selectedReferral && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="fixed inset-0 bg-black/50" onClick={() => setShowDetailsModal(false)} />
            <div className="relative bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Referral Details</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${getPriorityColor(selectedReferral.priority)}`}>
                      {selectedReferral.priority}
                    </span>
                    <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${getStatusColor(selectedReferral.status)}`}>
                      {selectedReferral.status}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDownloadPdf(selectedReferral.id)}
                    className="px-3 py-1.5 text-sm text-purple-600 border border-purple-200 rounded-lg hover:bg-purple-50"
                  >
                    Download PDF
                  </button>
                  <button onClick={() => setShowDetailsModal(false)} className="text-gray-400 hover:text-gray-600">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
              <div className="p-6 space-y-6">
                {/* Patient Info */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Patient</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Name</p>
                      <p className="font-medium">{selectedReferral.patient_name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Contact</p>
                      <p className="font-medium">{selectedReferral.contact_number || 'N/A'}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-sm text-gray-500">Address</p>
                      <p className="font-medium">{selectedReferral.address || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                {/* Referral Info */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Referral</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Date & Time</p>
                      <p className="font-medium">{selectedReferral.referral_date} {selectedReferral.referral_time}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Type</p>
                      <p className="font-medium">{selectedReferral.referral_type}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">From</p>
                      <p className="font-medium">{selectedReferral.referring_facility}</p>
                      <p className="text-sm text-gray-500">{selectedReferral.referring_physician}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">To</p>
                      <p className="font-medium">{selectedReferral.receiving_facility}</p>
                      {selectedReferral.receiving_department && (
                        <p className="text-sm text-gray-500">{selectedReferral.receiving_department}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Clinical Info */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Clinical Information</h4>
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-gray-500">Chief Complaint</p>
                      <p className="font-medium">{selectedReferral.chief_complaint}</p>
                    </div>
                    {selectedReferral.diagnosis && (
                      <div>
                        <p className="text-sm text-gray-500">Diagnosis</p>
                        <p className="font-medium">{selectedReferral.diagnosis}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-sm text-gray-500">Reason for Referral</p>
                      <p className="font-medium">{selectedReferral.reason_for_referral}</p>
                    </div>
                    {selectedReferral.treatment_rendered && (
                      <div>
                        <p className="text-sm text-gray-500">Treatment Rendered</p>
                        <p className="font-medium">{selectedReferral.treatment_rendered}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Status Update */}
                {selectedReferral.status !== 'completed' && selectedReferral.status !== 'cancelled' && (
                  <div className="pt-4 border-t border-gray-100">
                    <h4 className="text-sm font-semibold text-gray-900 mb-3">Update Status</h4>
                    <div className="flex gap-2">
                      {selectedReferral.status === 'pending' && (
                        <>
                          {isAdmin && (
                            <button
                              onClick={() => { handleApprove(selectedReferral.id); setShowDetailsModal(false); }}
                              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                            >
                              Approve
                            </button>
                          )}
                          <button
                            onClick={() => { handleUpdateStatus(selectedReferral.id, 'cancelled'); setShowDetailsModal(false); }}
                            className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {selectedReferral.status === 'approved' && (
                        <button
                          onClick={() => { handleUpdateStatus(selectedReferral.id, 'transferred'); setShowDetailsModal(false); }}
                          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                        >
                          Mark as Transferred
                        </button>
                      )}
                      {selectedReferral.status === 'transferred' && (
                        <button
                          onClick={() => { handleUpdateStatus(selectedReferral.id, 'completed'); setShowDetailsModal(false); }}
                          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                        >
                          Mark as Completed
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReferralsPage;
