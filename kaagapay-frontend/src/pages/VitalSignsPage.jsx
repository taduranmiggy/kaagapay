import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { vitalSignsService } from '../services';

const VitalSignsPage = () => {
  const { user } = useAuth();
  const [vitalSigns, setVitalSigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statistics, setStatistics] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    date_from: '',
    date_to: '',
    bp_classification: '',
    rhu: user?.rhu_assigned || '',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [editMode, setEditMode] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    patient_id: '',
    patient_name: '',
    date_taken: new Date().toISOString().split('T')[0],
    time_taken: new Date().toTimeString().slice(0, 5),
    systolic_bp: '',
    diastolic_bp: '',
    heart_rate: '',
    temperature: '',
    respiratory_rate: '',
    weight: '',
    height: '',
    oxygen_saturation: '',
    pain_level: '',
    notes: '',
    rhu_assigned: user?.rhu_assigned || 'RHU1',
  });

  const isStaffOrAdmin = ['staff', 'admin', 'super_admin'].includes(user?.role);

  const bpClassifications = {
    normal: { label: 'Normal', color: 'bg-green-100 text-green-800', range: '<120/80' },
    elevated: { label: 'Elevated', color: 'bg-yellow-100 text-yellow-800', range: '120-129/<80' },
    stage1: { label: 'Stage 1 Hypertension', color: 'bg-orange-100 text-orange-800', range: '130-139/80-89' },
    stage2: { label: 'Stage 2 Hypertension', color: 'bg-red-100 text-red-800', range: '≥140/≥90' },
    crisis: { label: 'Hypertensive Crisis', color: 'bg-red-200 text-red-900', range: '>180/>120' },
  };

  const getBPClassification = (systolic, diastolic) => {
    if (systolic >= 180 || diastolic >= 120) return 'crisis';
    if (systolic >= 140 || diastolic >= 90) return 'stage2';
    if (systolic >= 130 || diastolic >= 80) return 'stage1';
    if (systolic >= 120 && diastolic < 80) return 'elevated';
    return 'normal';
  };

  const getBMI = (weight, height) => {
    if (!weight || !height) return null;
    const heightInMeters = height / 100;
    return (weight / (heightInMeters * heightInMeters)).toFixed(1);
  };

  const getBMIClassification = (bmi) => {
    if (!bmi) return null;
    if (bmi < 18.5) return { label: 'Underweight', color: 'text-blue-600' };
    if (bmi < 25) return { label: 'Normal', color: 'text-green-600' };
    if (bmi < 30) return { label: 'Overweight', color: 'text-yellow-600' };
    return { label: 'Obese', color: 'text-red-600' };
  };

  const fetchVitalSigns = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        per_page: 15,
        search: searchTerm || undefined,
        ...filters,
      };

      const response = await vitalSignsService.getAll(params);
      setVitalSigns(response.data?.data?.data || response.data?.data || []);
      setTotalPages(response.data?.data?.last_page || 1);
    } catch (error) {
      console.error('Failed to fetch vital signs:', error);
      setError('Failed to load vital signs records');
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm, filters]);

  const fetchStatistics = useCallback(async () => {
    try {
      const response = await vitalSignsService.getStatistics({ rhu: filters.rhu });
      setStatistics(response.data?.data || null);
    } catch (error) {
      console.error('Failed to fetch statistics:', error);
    }
  }, [filters.rhu]);

  useEffect(() => {
    if (isStaffOrAdmin) {
      fetchVitalSigns();
      fetchStatistics();
    }
  }, [fetchVitalSigns, fetchStatistics, isStaffOrAdmin]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
    setCurrentPage(1);
  };

  const resetForm = () => {
    setFormData({
      patient_id: '',
      patient_name: '',
      date_taken: new Date().toISOString().split('T')[0],
      time_taken: new Date().toTimeString().slice(0, 5),
      systolic_bp: '',
      diastolic_bp: '',
      heart_rate: '',
      temperature: '',
      respiratory_rate: '',
      weight: '',
      height: '',
      oxygen_saturation: '',
      pain_level: '',
      notes: '',
      rhu_assigned: user?.rhu_assigned || 'RHU1',
    });
    setEditMode(false);
    setSelectedRecord(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (editMode && selectedRecord) {
        await vitalSignsService.update(selectedRecord.id, formData);
        setSuccess('Vital signs record updated successfully');
      } else {
        await vitalSignsService.create(formData);
        setSuccess('Vital signs recorded successfully');
      }
      setShowModal(false);
      resetForm();
      fetchVitalSigns();
      fetchStatistics();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to save vital signs');
    }
  };

  const handleEdit = (record) => {
    setSelectedRecord(record);
    setFormData({
      patient_id: record.patient_id || '',
      patient_name: record.patient_name || '',
      date_taken: record.date_taken || '',
      time_taken: record.time_taken || '',
      systolic_bp: record.systolic_bp || '',
      diastolic_bp: record.diastolic_bp || '',
      heart_rate: record.heart_rate || '',
      temperature: record.temperature || '',
      respiratory_rate: record.respiratory_rate || '',
      weight: record.weight || '',
      height: record.height || '',
      oxygen_saturation: record.oxygen_saturation || '',
      pain_level: record.pain_level || '',
      notes: record.notes || '',
      rhu_assigned: record.rhu_assigned || user?.rhu_assigned || 'RHU1',
    });
    setEditMode(true);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    
    try {
      await vitalSignsService.delete(id);
      setSuccess('Record deleted successfully');
      fetchVitalSigns();
      fetchStatistics();
    } catch (error) {
      setError('Failed to delete record');
    }
  };

  const handleViewDetails = (record) => {
    setSelectedRecord(record);
    setShowDetailsModal(true);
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
          <h1 className="text-2xl font-bold text-gray-900">Vital Signs</h1>
          <p className="text-gray-500 mt-1">Record and monitor patient vital signs</p>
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
          Record Vital Signs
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-100 rounded-lg">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Today's Records</p>
                <p className="text-2xl font-bold text-gray-900">{statistics.today_count || 0}</p>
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
                <p className="text-sm text-gray-500">Normal BP</p>
                <p className="text-2xl font-bold text-green-600">{statistics.normal_bp || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-yellow-100 rounded-lg">
                <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Elevated BP</p>
                <p className="text-2xl font-bold text-yellow-600">{statistics.elevated_bp || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-red-100 rounded-lg">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Hypertensive</p>
                <p className="text-2xl font-bold text-red-600">{statistics.hypertensive || 0}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-2">
            <input
              type="text"
              placeholder="Search patient name..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <input
              type="date"
              name="date_from"
              value={filters.date_from}
              onChange={handleFilterChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="From date"
            />
          </div>
          <div>
            <input
              type="date"
              name="date_to"
              value={filters.date_to}
              onChange={handleFilterChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="To date"
            />
          </div>
          <div>
            <select
              name="bp_classification"
              value={filters.bp_classification}
              onChange={handleFilterChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All BP Status</option>
              <option value="normal">Normal</option>
              <option value="elevated">Elevated</option>
              <option value="stage1">Stage 1 Hypertension</option>
              <option value="stage2">Stage 2 Hypertension</option>
              <option value="crisis">Hypertensive Crisis</option>
            </select>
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date/Time</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">BP</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">HR</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Temp</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">BMI</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                    </div>
                  </td>
                </tr>
              ) : vitalSigns.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center text-gray-500">
                    No vital signs records found
                  </td>
                </tr>
              ) : (
                vitalSigns.map((record) => {
                  const bpClass = getBPClassification(record.systolic_bp, record.diastolic_bp);
                  const bmi = getBMI(record.weight, record.height);
                  const bmiClass = getBMIClassification(bmi);
                  
                  return (
                    <tr key={record.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{record.patient_name || record.patient?.name || 'N/A'}</div>
                        <div className="text-sm text-gray-500">ID: {record.patient_id}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        <div>{record.date_taken}</div>
                        <div className="text-gray-400">{record.time_taken}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-semibold text-gray-900">
                          {record.systolic_bp}/{record.diastolic_bp}
                        </span>
                        <span className="text-sm text-gray-500 ml-1">mmHg</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${bpClassifications[bpClass]?.color}`}>
                          {bpClassifications[bpClass]?.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {record.heart_rate ? `${record.heart_rate} bpm` : '-'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {record.temperature ? `${record.temperature}°C` : '-'}
                      </td>
                      <td className="px-6 py-4">
                        {bmi ? (
                          <div>
                            <span className="font-medium">{bmi}</span>
                            <div className={`text-xs ${bmiClass?.color}`}>{bmiClass?.label}</div>
                          </div>
                        ) : '-'}
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button
                          onClick={() => handleViewDetails(record)}
                          className="text-blue-600 hover:text-blue-800"
                          title="View Details"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleEdit(record)}
                          className="text-yellow-600 hover:text-yellow-800"
                          title="Edit"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleDelete(record.id)}
                          className="text-red-600 hover:text-red-800"
                          title="Delete"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  );
                })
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
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-sm text-gray-600">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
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
            <div className="relative bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="px-6 py-4 border-b border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900">
                  {editMode ? 'Edit Vital Signs' : 'Record Vital Signs'}
                </h3>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Patient Name *
                    </label>
                    <input
                      type="text"
                      name="patient_name"
                      value={formData.patient_name}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="Enter patient name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Patient ID
                    </label>
                    <input
                      type="text"
                      name="patient_id"
                      value={formData.patient_id}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="Patient ID"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Date *
                    </label>
                    <input
                      type="date"
                      name="date_taken"
                      value={formData.date_taken}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Time *
                    </label>
                    <input
                      type="time"
                      name="time_taken"
                      value={formData.time_taken}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="border-t border-gray-100 pt-4">
                  <h4 className="text-sm font-semibold text-gray-900 mb-3">Blood Pressure</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Systolic (mmHg) *
                      </label>
                      <input
                        type="number"
                        name="systolic_bp"
                        value={formData.systolic_bp}
                        onChange={handleInputChange}
                        required
                        min="60"
                        max="250"
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        placeholder="120"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Diastolic (mmHg) *
                      </label>
                      <input
                        type="number"
                        name="diastolic_bp"
                        value={formData.diastolic_bp}
                        onChange={handleInputChange}
                        required
                        min="40"
                        max="180"
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        placeholder="80"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Heart Rate (bpm)
                    </label>
                    <input
                      type="number"
                      name="heart_rate"
                      value={formData.heart_rate}
                      onChange={handleInputChange}
                      min="30"
                      max="220"
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="72"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Temperature (°C)
                    </label>
                    <input
                      type="number"
                      name="temperature"
                      value={formData.temperature}
                      onChange={handleInputChange}
                      step="0.1"
                      min="35"
                      max="42"
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="36.5"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Respiratory Rate
                    </label>
                    <input
                      type="number"
                      name="respiratory_rate"
                      value={formData.respiratory_rate}
                      onChange={handleInputChange}
                      min="8"
                      max="40"
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="16"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Weight (kg)
                    </label>
                    <input
                      type="number"
                      name="weight"
                      value={formData.weight}
                      onChange={handleInputChange}
                      step="0.1"
                      min="1"
                      max="300"
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="65"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Height (cm)
                    </label>
                    <input
                      type="number"
                      name="height"
                      value={formData.height}
                      onChange={handleInputChange}
                      min="50"
                      max="250"
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="165"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      O2 Saturation (%)
                    </label>
                    <input
                      type="number"
                      name="oxygen_saturation"
                      value={formData.oxygen_saturation}
                      onChange={handleInputChange}
                      min="70"
                      max="100"
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="98"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Pain Level (0-10)
                  </label>
                  <input
                    type="range"
                    name="pain_level"
                    value={formData.pain_level || 0}
                    onChange={handleInputChange}
                    min="0"
                    max="10"
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>No Pain (0)</span>
                    <span className="font-medium">{formData.pain_level || 0}</span>
                    <span>Severe (10)</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Notes
                  </label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleInputChange}
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Additional notes..."
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                  >
                    {editMode ? 'Update' : 'Save'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {showDetailsModal && selectedRecord && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="fixed inset-0 bg-black/50" onClick={() => setShowDetailsModal(false)} />
            <div className="relative bg-white rounded-xl shadow-xl max-w-lg w-full">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Vital Signs Details</h3>
                <button onClick={() => setShowDetailsModal(false)} className="text-gray-400 hover:text-gray-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Patient</p>
                    <p className="font-medium">{selectedRecord.patient_name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Date/Time</p>
                    <p className="font-medium">{selectedRecord.date_taken} {selectedRecord.time_taken}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Blood Pressure</p>
                    <p className="font-medium text-lg">{selectedRecord.systolic_bp}/{selectedRecord.diastolic_bp} mmHg</p>
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${bpClassifications[getBPClassification(selectedRecord.systolic_bp, selectedRecord.diastolic_bp)]?.color}`}>
                      {bpClassifications[getBPClassification(selectedRecord.systolic_bp, selectedRecord.diastolic_bp)]?.label}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Heart Rate</p>
                    <p className="font-medium">{selectedRecord.heart_rate || 'N/A'} bpm</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Temperature</p>
                    <p className="font-medium">{selectedRecord.temperature || 'N/A'} °C</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Respiratory Rate</p>
                    <p className="font-medium">{selectedRecord.respiratory_rate || 'N/A'} /min</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Weight</p>
                    <p className="font-medium">{selectedRecord.weight || 'N/A'} kg</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Height</p>
                    <p className="font-medium">{selectedRecord.height || 'N/A'} cm</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">BMI</p>
                    {(() => {
                      const bmi = getBMI(selectedRecord.weight, selectedRecord.height);
                      const bmiClass = getBMIClassification(bmi);
                      return bmi ? (
                        <p className={`font-medium ${bmiClass?.color}`}>{bmi} ({bmiClass?.label})</p>
                      ) : <p className="font-medium">N/A</p>;
                    })()}
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">O2 Saturation</p>
                    <p className="font-medium">{selectedRecord.oxygen_saturation || 'N/A'}%</p>
                  </div>
                </div>
                {selectedRecord.pain_level !== null && (
                  <div>
                    <p className="text-sm text-gray-500">Pain Level</p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${selectedRecord.pain_level <= 3 ? 'bg-green-500' : selectedRecord.pain_level <= 6 ? 'bg-yellow-500' : 'bg-red-500'}`}
                          style={{ width: `${(selectedRecord.pain_level / 10) * 100}%` }}
                        />
                      </div>
                      <span className="font-medium">{selectedRecord.pain_level}/10</span>
                    </div>
                  </div>
                )}
                {selectedRecord.notes && (
                  <div>
                    <p className="text-sm text-gray-500">Notes</p>
                    <p className="text-gray-700">{selectedRecord.notes}</p>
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

export default VitalSignsPage;
