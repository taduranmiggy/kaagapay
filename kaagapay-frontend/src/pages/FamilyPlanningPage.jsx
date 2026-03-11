import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { familyPlanningService } from '../services';

const FamilyPlanningPage = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statistics, setStatistics] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [dueForResupply, setDueForResupply] = useState([]);
  const [showResupplyModal, setShowResupplyModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    method: '',
    status: '',
    rhu: user?.rhu_assigned || '',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [editMode, setEditMode] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Family Planning Methods
  const fpMethods = {
    natural: {
      label: 'Natural/Fertility Awareness',
      methods: ['LAM', 'BBT', 'SDM', 'Cervical Mucus', 'Withdrawal']
    },
    artificial: {
      label: 'Artificial Methods',
      methods: ['Pills (COC)', 'Pills (POP)', 'Injectable (DMPA)', 'IUD', 'Implant', 'Condom', 'Female Condom']
    },
    permanent: {
      label: 'Permanent Methods',
      methods: ['BTL (Tubal Ligation)', 'NSV (Vasectomy)']
    }
  };

  const allMethods = Object.values(fpMethods).flatMap(cat => cat.methods);

  const [formData, setFormData] = useState({
    patient_id: '',
    patient_name: '',
    date_of_birth: '',
    address: '',
    contact_number: '',
    civil_status: 'married',
    spouse_name: '',
    number_of_children: 0,
    date_registered: new Date().toISOString().split('T')[0],
    method: '',
    previous_method: '',
    reason_for_fp: '',
    medical_history: '',
    menstrual_history: '',
    obstetric_score: '',
    status: 'active',
    dropout_reason: '',
    notes: '',
    rhu_assigned: user?.rhu_assigned || 'RHU1',
  });

  const [serviceData, setServiceData] = useState({
    service_date: new Date().toISOString().split('T')[0],
    service_type: 'supply',
    method_provided: '',
    quantity: 1,
    batch_number: '',
    next_service_date: '',
    side_effects_reported: '',
    counseling_given: false,
    provider: user?.name || '',
    notes: '',
  });

  const isStaffOrAdmin = ['staff', 'admin', 'super_admin'].includes(user?.role);

  const civilStatusOptions = ['single', 'married', 'widowed', 'separated', 'live-in'];

  const reasonsForFP = [
    'Spacing',
    'Limiting',
    'Health Reasons',
    'Economic Reasons',
    'Career/Education',
    'Other'
  ];

  const fetchRecords = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        per_page: 15,
        search: searchTerm || undefined,
        ...filters,
      };

      const response = await familyPlanningService.getAll(params);
      setRecords(response.data?.data?.data || response.data?.data || []);
      setTotalPages(response.data?.data?.last_page || 1);
    } catch (error) {
      console.error('Failed to fetch family planning records:', error);
      setError('Failed to load family planning records');
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm, filters]);

  const fetchStatistics = useCallback(async () => {
    try {
      const response = await familyPlanningService.getStatistics({ rhu: filters.rhu });
      setStatistics(response.data?.data || null);
    } catch (error) {
      console.error('Failed to fetch statistics:', error);
    }
  }, [filters.rhu]);

  const fetchDueForResupply = useCallback(async () => {
    try {
      const response = await familyPlanningService.getDueForResupply({ rhu: filters.rhu });
      setDueForResupply(response.data?.data || []);
    } catch (error) {
      console.error('Failed to fetch due for resupply:', error);
    }
  }, [filters.rhu]);

  useEffect(() => {
    if (isStaffOrAdmin) {
      fetchRecords();
      fetchStatistics();
      fetchDueForResupply();
    }
  }, [fetchRecords, fetchStatistics, fetchDueForResupply, isStaffOrAdmin]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleServiceInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    // Auto-calculate next service date based on method
    if (name === 'method_provided' && value) {
      let nextDate = new Date(serviceData.service_date);
      switch (value) {
        case 'Pills (COC)':
        case 'Pills (POP)':
          nextDate.setMonth(nextDate.getMonth() + 1);
          break;
        case 'Injectable (DMPA)':
          nextDate.setMonth(nextDate.getMonth() + 3);
          break;
        case 'IUD':
          nextDate.setFullYear(nextDate.getFullYear() + 5);
          break;
        case 'Implant':
          nextDate.setFullYear(nextDate.getFullYear() + 3);
          break;
        case 'Condom':
        case 'Female Condom':
          nextDate.setMonth(nextDate.getMonth() + 1);
          break;
        default:
          break;
      }
      setServiceData(prev => ({
        ...prev,
        method_provided: value,
        next_service_date: nextDate.toISOString().split('T')[0],
      }));
    } else {
      setServiceData(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value,
      }));
    }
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
      date_of_birth: '',
      address: '',
      contact_number: '',
      civil_status: 'married',
      spouse_name: '',
      number_of_children: 0,
      date_registered: new Date().toISOString().split('T')[0],
      method: '',
      previous_method: '',
      reason_for_fp: '',
      medical_history: '',
      menstrual_history: '',
      obstetric_score: '',
      status: 'active',
      dropout_reason: '',
      notes: '',
      rhu_assigned: user?.rhu_assigned || 'RHU1',
    });
    setEditMode(false);
    setSelectedRecord(null);
  };

  const resetServiceForm = () => {
    setServiceData({
      service_date: new Date().toISOString().split('T')[0],
      service_type: 'supply',
      method_provided: selectedRecord?.method || '',
      quantity: 1,
      batch_number: '',
      next_service_date: '',
      side_effects_reported: '',
      counseling_given: false,
      provider: user?.name || '',
      notes: '',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (editMode && selectedRecord) {
        await familyPlanningService.update(selectedRecord.id, formData);
        setSuccess('Family planning record updated successfully');
      } else {
        await familyPlanningService.create(formData);
        setSuccess('Family planning record created successfully');
      }
      setShowModal(false);
      resetForm();
      fetchRecords();
      fetchStatistics();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to save record');
    }
  };

  const handleServiceSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      await familyPlanningService.addService(selectedRecord.id, serviceData);
      setSuccess('Service recorded successfully');
      setShowServiceModal(false);
      resetServiceForm();
      fetchRecords();
      fetchDueForResupply();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to record service');
    }
  };

  const handleEdit = (record) => {
    setSelectedRecord(record);
    setFormData({
      patient_id: record.patient_id || '',
      patient_name: record.patient_name || '',
      date_of_birth: record.date_of_birth || '',
      address: record.address || '',
      contact_number: record.contact_number || '',
      civil_status: record.civil_status || 'married',
      spouse_name: record.spouse_name || '',
      number_of_children: record.number_of_children || 0,
      date_registered: record.date_registered || '',
      method: record.method || '',
      previous_method: record.previous_method || '',
      reason_for_fp: record.reason_for_fp || '',
      medical_history: record.medical_history || '',
      menstrual_history: record.menstrual_history || '',
      obstetric_score: record.obstetric_score || '',
      status: record.status || 'active',
      dropout_reason: record.dropout_reason || '',
      notes: record.notes || '',
      rhu_assigned: record.rhu_assigned || user?.rhu_assigned || 'RHU1',
    });
    setEditMode(true);
    setShowModal(true);
  };

  const handleAddService = (record) => {
    setSelectedRecord(record);
    setServiceData({
      ...serviceData,
      method_provided: record.method || '',
    });
    setShowServiceModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    
    try {
      await familyPlanningService.delete(id);
      setSuccess('Record deleted successfully');
      fetchRecords();
      fetchStatistics();
    } catch (error) {
      setError('Failed to delete record');
    }
  };

  const handleViewDetails = async (record) => {
    try {
      const response = await familyPlanningService.getServices(record.id);
      setSelectedRecord({ ...record, services: response.data?.data || [] });
      setShowDetailsModal(true);
    } catch (error) {
      setSelectedRecord(record);
      setShowDetailsModal(true);
    }
  };

  const getMethodCategory = (method) => {
    for (const [key, cat] of Object.entries(fpMethods)) {
      if (cat.methods.includes(method)) {
        return key;
      }
    }
    return 'other';
  };

  const getMethodColor = (method) => {
    const category = getMethodCategory(method);
    switch (category) {
      case 'natural': return 'bg-green-100 text-green-800';
      case 'artificial': return 'bg-blue-100 text-blue-800';
      case 'permanent': return 'bg-purple-100 text-purple-800';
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
          <h1 className="text-2xl font-bold text-gray-900">Family Planning</h1>
          <p className="text-gray-500 mt-1">FP acceptor records and service tracking</p>
        </div>
        <div className="flex gap-2">
          {dueForResupply.length > 0 && (
            <button
              onClick={() => setShowResupplyModal(true)}
              className="inline-flex items-center px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {dueForResupply.length} Due for Resupply
            </button>
          )}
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
            New FP Acceptor
          </button>
        </div>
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Acceptors</p>
                <p className="text-2xl font-bold text-gray-900">{statistics.total || 0}</p>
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
                <p className="text-sm text-gray-500">Active</p>
                <p className="text-2xl font-bold text-green-600">{statistics.active || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-100 rounded-lg">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Pills Users</p>
                <p className="text-2xl font-bold text-blue-600">{statistics.pills || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-purple-100 rounded-lg">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Injectable</p>
                <p className="text-2xl font-bold text-purple-600">{statistics.injectable || 0}</p>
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
                <p className="text-sm text-gray-500">Due Resupply</p>
                <p className="text-2xl font-bold text-yellow-600">{statistics.due_resupply || dueForResupply.length}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <input
              type="text"
              placeholder="Search acceptor name..."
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
              name="method"
              value={filters.method}
              onChange={handleFilterChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Methods</option>
              {Object.entries(fpMethods).map(([key, cat]) => (
                <optgroup key={key} label={cat.label}>
                  {cat.methods.map(m => <option key={m} value={m}>{m}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
          <div>
            <select
              name="status"
              value={filters.status}
              onChange={handleFilterChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="dropout">Dropout</option>
              <option value="switched">Switched Method</option>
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
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acceptor</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Method</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date Registered</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Next Service</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                    </div>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                    No family planning records found
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{record.patient_name}</div>
                      <div className="text-sm text-gray-500">{record.contact_number}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getMethodColor(record.method)}`}>
                        {record.method}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                        record.status === 'active' ? 'bg-green-100 text-green-800' :
                        record.status === 'dropout' ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {record.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {record.date_registered}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {record.next_service_date ? (
                        <span className={`${new Date(record.next_service_date) < new Date() ? 'text-red-600 font-medium' : 'text-gray-600'}`}>
                          {record.next_service_date}
                          {new Date(record.next_service_date) < new Date() && ' (Overdue)'}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        onClick={() => handleAddService(record)}
                        className="text-green-600 hover:text-green-800"
                        title="Add Service"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                      </button>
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
            <div className="relative bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
                <h3 className="text-lg font-semibold text-gray-900">
                  {editMode ? 'Edit FP Record' : 'New FP Acceptor'}
                </h3>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                    <input type="text" name="patient_name" value={formData.patient_name} onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
                    <input type="date" name="date_of_birth" value={formData.date_of_birth} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Contact Number</label>
                    <input type="text" name="contact_number" value={formData.contact_number} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Civil Status</label>
                    <select name="civil_status" value={formData.civil_status} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500">
                      {civilStatusOptions.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Spouse Name</label>
                    <input type="text" name="spouse_name" value={formData.spouse_name} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">No. of Children</label>
                    <input type="number" name="number_of_children" value={formData.number_of_children} onChange={handleInputChange} min="0" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                  <input type="text" name="address" value={formData.address} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">FP Method *</label>
                    <select name="method" value={formData.method} onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500">
                      <option value="">Select Method</option>
                      {Object.entries(fpMethods).map(([key, cat]) => (
                        <optgroup key={key} label={cat.label}>
                          {cat.methods.map(m => <option key={m} value={m}>{m}</option>)}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Reason for FP</label>
                    <select name="reason_for_fp" value={formData.reason_for_fp} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500">
                      <option value="">Select Reason</option>
                      {reasonsForFP.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Date Registered</label>
                    <input type="date" name="date_registered" value={formData.date_registered} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                    <select name="status" value={formData.status} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500">
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="dropout">Dropout</option>
                      <option value="switched">Switched Method</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                  <textarea name="notes" value={formData.notes} onChange={handleInputChange} rows={2} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                  <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">{editMode ? 'Update' : 'Save'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Add Service Modal */}
      {showServiceModal && selectedRecord && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="fixed inset-0 bg-black/50" onClick={() => setShowServiceModal(false)} />
            <div className="relative bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
              <div className="px-6 py-4 border-b border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900">Record FP Service</h3>
                <p className="text-sm text-gray-500">{selectedRecord.patient_name}</p>
              </div>
              <form onSubmit={handleServiceSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
                    <input type="date" name="service_date" value={serviceData.service_date} onChange={handleServiceInputChange} required className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Service Type</label>
                    <select name="service_type" value={serviceData.service_type} onChange={handleServiceInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500">
                      <option value="supply">Supply</option>
                      <option value="counseling">Counseling</option>
                      <option value="followup">Follow-up</option>
                      <option value="insertion">Insertion</option>
                      <option value="removal">Removal</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Method Provided</label>
                    <select name="method_provided" value={serviceData.method_provided} onChange={handleServiceInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500">
                      <option value="">Select Method</option>
                      {allMethods.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                    <input type="number" name="quantity" value={serviceData.quantity} onChange={handleServiceInputChange} min="1" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Next Service Date</label>
                  <input type="date" name="next_service_date" value={serviceData.next_service_date} onChange={handleServiceInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Side Effects Reported</label>
                  <textarea name="side_effects_reported" value={serviceData.side_effects_reported} onChange={handleServiceInputChange} rows={2} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" name="counseling_given" checked={serviceData.counseling_given} onChange={handleServiceInputChange} className="w-4 h-4 text-primary-600 border-gray-300 rounded" />
                  <label className="text-sm text-gray-700">Counseling Given</label>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                  <button type="button" onClick={() => setShowServiceModal(false)} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Save Service</button>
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
            <div className="relative bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">FP Record Details</h3>
                  <p className="text-sm text-gray-500">{selectedRecord.patient_name}</p>
                </div>
                <button onClick={() => setShowDetailsModal(false)} className="text-gray-400 hover:text-gray-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="p-6">
                {/* Info */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                  <div>
                    <p className="text-sm text-gray-500">Method</p>
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getMethodColor(selectedRecord.method)}`}>
                      {selectedRecord.method}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Status</p>
                    <p className="font-medium">{selectedRecord.status}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Registered</p>
                    <p className="font-medium">{selectedRecord.date_registered}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Civil Status</p>
                    <p className="font-medium">{selectedRecord.civil_status}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Spouse</p>
                    <p className="font-medium">{selectedRecord.spouse_name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">No. of Children</p>
                    <p className="font-medium">{selectedRecord.number_of_children}</p>
                  </div>
                </div>

                {/* Service History */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 mb-4">Service History</h4>
                  {selectedRecord.services?.length > 0 ? (
                    <div className="space-y-3">
                      {selectedRecord.services.map((service, i) => (
                        <div key={i} className="p-3 border border-gray-200 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium text-gray-900">{service.service_date}</span>
                            <span className="text-xs px-2 py-1 bg-gray-100 rounded-full">{service.service_type}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div><span className="text-gray-500">Method:</span> {service.method_provided}</div>
                            <div><span className="text-gray-500">Qty:</span> {service.quantity}</div>
                          </div>
                          {service.side_effects_reported && (
                            <p className="mt-2 text-sm text-red-600">Side effects: {service.side_effects_reported}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-4">No services recorded yet</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Due for Resupply Modal */}
      {showResupplyModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="fixed inset-0 bg-black/50" onClick={() => setShowResupplyModal(false)} />
            <div className="relative bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-yellow-50">
                <h3 className="text-lg font-semibold text-yellow-800">Due for Resupply</h3>
                <button onClick={() => setShowResupplyModal(false)} className="text-yellow-400 hover:text-yellow-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="overflow-y-auto max-h-[60vh]">
                {dueForResupply.length === 0 ? (
                  <div className="p-6 text-center text-gray-500">No acceptors due for resupply</div>
                ) : (
                  <table className="w-full">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Method</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Due Date</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Contact</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {dueForResupply.map((item, i) => (
                        <tr key={i} className="hover:bg-yellow-50">
                          <td className="px-4 py-3 font-medium text-gray-900">{item.patient_name}</td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getMethodColor(item.method)}`}>
                              {item.method}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-red-600 font-medium">{item.next_service_date}</td>
                          <td className="px-4 py-3 text-sm text-gray-600">{item.contact_number}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FamilyPlanningPage;
