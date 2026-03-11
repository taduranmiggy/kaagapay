import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { immunizationService } from '../services';

const ImmunizationPage = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statistics, setStatistics] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [overdueList, setOverdueList] = useState([]);
  const [showOverdueModal, setShowOverdueModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    vaccine_name: '',
    status: '',
    age_group: '',
    rhu: user?.rhu_assigned || '',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [editMode, setEditMode] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // EPI (Expanded Program on Immunization) Vaccines for Children
  const epiVaccines = [
    { name: 'BCG', fullName: 'Bacillus Calmette-Guérin', ageWeeks: 0, doses: 1 },
    { name: 'Hepatitis B', fullName: 'Hepatitis B Vaccine', ageWeeks: 0, doses: 1, note: 'Within 24 hours of birth' },
    { name: 'Pentavalent 1', fullName: 'DPT-HepB-Hib', ageWeeks: 6, doses: 1 },
    { name: 'Pentavalent 2', fullName: 'DPT-HepB-Hib', ageWeeks: 10, doses: 1 },
    { name: 'Pentavalent 3', fullName: 'DPT-HepB-Hib', ageWeeks: 14, doses: 1 },
    { name: 'OPV 1', fullName: 'Oral Polio Vaccine', ageWeeks: 6, doses: 1 },
    { name: 'OPV 2', fullName: 'Oral Polio Vaccine', ageWeeks: 10, doses: 1 },
    { name: 'OPV 3', fullName: 'Oral Polio Vaccine', ageWeeks: 14, doses: 1 },
    { name: 'IPV 1', fullName: 'Inactivated Polio Vaccine', ageWeeks: 14, doses: 1 },
    { name: 'IPV 2', fullName: 'Inactivated Polio Vaccine', ageWeeks: 36, doses: 1 },
    { name: 'PCV 1', fullName: 'Pneumococcal Conjugate Vaccine', ageWeeks: 6, doses: 1 },
    { name: 'PCV 2', fullName: 'Pneumococcal Conjugate Vaccine', ageWeeks: 10, doses: 1 },
    { name: 'PCV 3', fullName: 'Pneumococcal Conjugate Vaccine', ageWeeks: 14, doses: 1 },
    { name: 'MMR 1', fullName: 'Measles-Mumps-Rubella', ageWeeks: 36, doses: 1, note: '9 months' },
    { name: 'MMR 2', fullName: 'Measles-Mumps-Rubella', ageWeeks: 52, doses: 1, note: '12 months' },
  ];

  const [formData, setFormData] = useState({
    patient_id: '',
    patient_name: '',
    date_of_birth: '',
    mother_name: '',
    father_name: '',
    address: '',
    contact_number: '',
    vaccine_name: '',
    dose_number: 1,
    date_given: new Date().toISOString().split('T')[0],
    next_dose_date: '',
    batch_number: '',
    site_given: 'left_arm',
    administered_by: user?.name || '',
    adverse_reaction: '',
    notes: '',
    rhu_assigned: user?.rhu_assigned || 'RHU1',
  });

  const isStaffOrAdmin = ['staff', 'admin', 'super_admin'].includes(user?.role);

  const siteOptions = [
    { value: 'left_arm', label: 'Left Arm' },
    { value: 'right_arm', label: 'Right Arm' },
    { value: 'left_thigh', label: 'Left Thigh' },
    { value: 'right_thigh', label: 'Right Thigh' },
    { value: 'oral', label: 'Oral' },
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

      const response = await immunizationService.getAll(params);
      setRecords(response.data?.data?.data || response.data?.data || []);
      setTotalPages(response.data?.data?.last_page || 1);
    } catch (error) {
      console.error('Failed to fetch immunization records:', error);
      setError('Failed to load immunization records');
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm, filters]);

  const fetchStatistics = useCallback(async () => {
    try {
      const response = await immunizationService.getStatistics({ rhu: filters.rhu });
      setStatistics(response.data?.data || null);
    } catch (error) {
      console.error('Failed to fetch statistics:', error);
    }
  }, [filters.rhu]);

  const fetchOverdue = useCallback(async () => {
    try {
      const response = await immunizationService.getOverdue({ rhu: filters.rhu });
      setOverdueList(response.data?.data || []);
    } catch (error) {
      console.error('Failed to fetch overdue:', error);
    }
  }, [filters.rhu]);

  useEffect(() => {
    if (isStaffOrAdmin) {
      fetchRecords();
      fetchStatistics();
      fetchOverdue();
    }
  }, [fetchRecords, fetchStatistics, fetchOverdue, isStaffOrAdmin]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));

    // Auto-calculate next dose date for certain vaccines
    if (name === 'vaccine_name' && value) {
      const vaccine = epiVaccines.find(v => v.name === value);
      if (vaccine) {
        // suggest next dose if there are more doses
        const nextVaccine = epiVaccines.find(v => 
          v.fullName === vaccine.fullName && 
          v.ageWeeks > vaccine.ageWeeks
        );
        if (nextVaccine && formData.date_given) {
          const baseDate = new Date(formData.date_given);
          const weeksDiff = nextVaccine.ageWeeks - vaccine.ageWeeks;
          baseDate.setDate(baseDate.getDate() + (weeksDiff * 7));
          setFormData(prev => ({
            ...prev,
            next_dose_date: baseDate.toISOString().split('T')[0],
          }));
        }
      }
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
      mother_name: '',
      father_name: '',
      address: '',
      contact_number: '',
      vaccine_name: '',
      dose_number: 1,
      date_given: new Date().toISOString().split('T')[0],
      next_dose_date: '',
      batch_number: '',
      site_given: 'left_arm',
      administered_by: user?.name || '',
      adverse_reaction: '',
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
        await immunizationService.update(selectedRecord.id, formData);
        setSuccess('Immunization record updated successfully');
      } else {
        await immunizationService.create(formData);
        setSuccess('Immunization recorded successfully');
      }
      setShowModal(false);
      resetForm();
      fetchRecords();
      fetchStatistics();
      fetchOverdue();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to save immunization record');
    }
  };

  const handleEdit = (record) => {
    setSelectedRecord(record);
    setFormData({
      patient_id: record.patient_id || '',
      patient_name: record.patient_name || '',
      date_of_birth: record.date_of_birth || '',
      mother_name: record.mother_name || '',
      father_name: record.father_name || '',
      address: record.address || '',
      contact_number: record.contact_number || '',
      vaccine_name: record.vaccine_name || '',
      dose_number: record.dose_number || 1,
      date_given: record.date_given || '',
      next_dose_date: record.next_dose_date || '',
      batch_number: record.batch_number || '',
      site_given: record.site_given || 'left_arm',
      administered_by: record.administered_by || '',
      adverse_reaction: record.adverse_reaction || '',
      notes: record.notes || '',
      rhu_assigned: record.rhu_assigned || user?.rhu_assigned || 'RHU1',
    });
    setEditMode(true);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    
    try {
      await immunizationService.delete(id);
      setSuccess('Record deleted successfully');
      fetchRecords();
      fetchStatistics();
    } catch (error) {
      setError('Failed to delete record');
    }
  };

  const handleViewDetails = (record) => {
    setSelectedRecord(record);
    setShowDetailsModal(true);
  };

  const handleViewSchedule = async (record) => {
    try {
      const response = await immunizationService.getSchedule(record.patient_id);
      setSelectedRecord({ ...record, schedule: response.data?.data || [] });
      setShowScheduleModal(true);
    } catch (error) {
      setError('Failed to fetch immunization schedule');
    }
  };

  const calculateAge = (dateOfBirth) => {
    if (!dateOfBirth) return 'N/A';
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    const ageInMonths = (today.getFullYear() - birthDate.getFullYear()) * 12 + 
                        (today.getMonth() - birthDate.getMonth());
    
    if (ageInMonths < 1) {
      const ageInDays = Math.floor((today - birthDate) / (1000 * 60 * 60 * 24));
      return `${ageInDays} days`;
    } else if (ageInMonths < 24) {
      return `${ageInMonths} months`;
    } else {
      return `${Math.floor(ageInMonths / 12)} years`;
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
          <h1 className="text-2xl font-bold text-gray-900">Immunization Records</h1>
          <p className="text-gray-500 mt-1">Track child vaccinations and EPI compliance</p>
        </div>
        <div className="flex gap-2">
          {overdueList.length > 0 && (
            <button
              onClick={() => setShowOverdueModal(true)}
              className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              {overdueList.length} Overdue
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
            Record Immunization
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Vaccines Given</p>
                <p className="text-2xl font-bold text-gray-900">{statistics.total || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-green-100 rounded-lg">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Fully Immunized</p>
                <p className="text-2xl font-bold text-green-600">{statistics.fully_immunized || 0}</p>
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
                <p className="text-sm text-gray-500">This Month</p>
                <p className="text-2xl font-bold text-yellow-600">{statistics.this_month || 0}</p>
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
                <p className="text-sm text-gray-500">Overdue</p>
                <p className="text-2xl font-bold text-red-600">{statistics.overdue || overdueList.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-purple-100 rounded-lg">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Coverage Rate</p>
                <p className="text-2xl font-bold text-purple-600">{statistics.coverage_rate || 0}%</p>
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
            <select
              name="vaccine_name"
              value={filters.vaccine_name}
              onChange={handleFilterChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Vaccines</option>
              {epiVaccines.map((v, i) => (
                <option key={i} value={v.name}>{v.name}</option>
              ))}
            </select>
          </div>
          <div>
            <select
              name="age_group"
              value={filters.age_group}
              onChange={handleFilterChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Ages</option>
              <option value="0-6m">0-6 months</option>
              <option value="6-12m">6-12 months</option>
              <option value="1-2y">1-2 years</option>
              <option value="2-5y">2-5 years</option>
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
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="overdue">Overdue</option>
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Child</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Age</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vaccine</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dose</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date Given</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Next Dose</th>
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
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-gray-500">
                    No immunization records found
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{record.patient_name}</div>
                      <div className="text-sm text-gray-500">{record.mother_name ? `Mother: ${record.mother_name}` : ''}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {calculateAge(record.date_of_birth)}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                        {record.vaccine_name}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      Dose {record.dose_number}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {record.date_given}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {record.next_dose_date ? (
                        <span className={`${new Date(record.next_dose_date) < new Date() ? 'text-red-600 font-medium' : 'text-gray-600'}`}>
                          {record.next_dose_date}
                          {new Date(record.next_dose_date) < new Date() && ' (Overdue)'}
                        </span>
                      ) : (
                        <span className="text-green-600">Complete</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        onClick={() => handleViewSchedule(record)}
                        className="text-purple-600 hover:text-purple-800"
                        title="View Schedule"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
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
                  {editMode ? 'Edit Immunization Record' : 'Record Immunization'}
                </h3>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {/* Child Information */}
                <div className="border-b border-gray-100 pb-4">
                  <h4 className="text-sm font-semibold text-gray-900 mb-3">Child Information</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Child's Name *
                      </label>
                      <input
                        type="text"
                        name="patient_name"
                        value={formData.patient_name}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Date of Birth *
                      </label>
                      <input
                        type="date"
                        name="date_of_birth"
                        value={formData.date_of_birth}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Mother's Name
                      </label>
                      <input
                        type="text"
                        name="mother_name"
                        value={formData.mother_name}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Contact Number
                      </label>
                      <input
                        type="text"
                        name="contact_number"
                        value={formData.contact_number}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Address
                    </label>
                    <input
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="Barangay, Municipality"
                    />
                  </div>
                </div>

                {/* Vaccine Information */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 mb-3">Vaccine Information</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Vaccine *
                      </label>
                      <select
                        name="vaccine_name"
                        value={formData.vaccine_name}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      >
                        <option value="">Select Vaccine</option>
                        {epiVaccines.map((v, i) => (
                          <option key={i} value={v.name}>{v.name} - {v.fullName}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Dose Number
                      </label>
                      <input
                        type="number"
                        name="dose_number"
                        value={formData.dose_number}
                        onChange={handleInputChange}
                        min="1"
                        max="5"
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Date Given *
                      </label>
                      <input
                        type="date"
                        name="date_given"
                        value={formData.date_given}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Next Dose Date
                      </label>
                      <input
                        type="date"
                        name="next_dose_date"
                        value={formData.next_dose_date}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Batch Number
                      </label>
                      <input
                        type="text"
                        name="batch_number"
                        value={formData.batch_number}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Site Given
                      </label>
                      <select
                        name="site_given"
                        value={formData.site_given}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      >
                        {siteOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Administered By
                  </label>
                  <input
                    type="text"
                    name="administered_by"
                    value={formData.administered_by}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Adverse Reaction (if any)
                  </label>
                  <textarea
                    name="adverse_reaction"
                    value={formData.adverse_reaction}
                    onChange={handleInputChange}
                    rows={2}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Note any adverse reactions observed..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Additional Notes
                  </label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleInputChange}
                    rows={2}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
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
                <h3 className="text-lg font-semibold text-gray-900">Immunization Details</h3>
                <button onClick={() => setShowDetailsModal(false)} className="text-gray-400 hover:text-gray-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Child's Name</p>
                    <p className="font-medium">{selectedRecord.patient_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Age</p>
                    <p className="font-medium">{calculateAge(selectedRecord.date_of_birth)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Vaccine</p>
                    <p className="font-medium">{selectedRecord.vaccine_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Dose</p>
                    <p className="font-medium">Dose {selectedRecord.dose_number}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Date Given</p>
                    <p className="font-medium">{selectedRecord.date_given}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Next Dose</p>
                    <p className="font-medium">{selectedRecord.next_dose_date || 'Complete'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Batch Number</p>
                    <p className="font-medium">{selectedRecord.batch_number || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Site</p>
                    <p className="font-medium">{siteOptions.find(s => s.value === selectedRecord.site_given)?.label || selectedRecord.site_given}</p>
                  </div>
                </div>
                {selectedRecord.administered_by && (
                  <div>
                    <p className="text-sm text-gray-500">Administered By</p>
                    <p className="font-medium">{selectedRecord.administered_by}</p>
                  </div>
                )}
                {selectedRecord.adverse_reaction && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                    <p className="text-sm font-medium text-red-800">Adverse Reaction</p>
                    <p className="text-red-700">{selectedRecord.adverse_reaction}</p>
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

      {/* Overdue List Modal */}
      {showOverdueModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="fixed inset-0 bg-black/50" onClick={() => setShowOverdueModal(false)} />
            <div className="relative bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-red-50">
                <h3 className="text-lg font-semibold text-red-800">Overdue Immunizations</h3>
                <button onClick={() => setShowOverdueModal(false)} className="text-red-400 hover:text-red-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="overflow-y-auto max-h-[60vh]">
                {overdueList.length === 0 ? (
                  <div className="p-6 text-center text-gray-500">No overdue immunizations</div>
                ) : (
                  <table className="w-full">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Child</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Vaccine</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Due Date</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Days Overdue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {overdueList.map((item, i) => (
                        <tr key={i} className="hover:bg-red-50">
                          <td className="px-4 py-3">
                            <div className="font-medium text-gray-900">{item.patient_name}</div>
                            <div className="text-sm text-gray-500">{item.contact_number}</div>
                          </td>
                          <td className="px-4 py-3 text-sm">{item.vaccine_name}</td>
                          <td className="px-4 py-3 text-sm">{item.next_dose_date}</td>
                          <td className="px-4 py-3">
                            <span className="inline-flex px-2 py-1 text-xs font-bold rounded-full bg-red-100 text-red-800">
                              {item.days_overdue} days
                            </span>
                          </td>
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

      {/* Schedule Modal */}
      {showScheduleModal && selectedRecord && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="fixed inset-0 bg-black/50" onClick={() => setShowScheduleModal(false)} />
            <div className="relative bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Immunization Schedule</h3>
                  <p className="text-sm text-gray-500">{selectedRecord.patient_name}</p>
                </div>
                <button onClick={() => setShowScheduleModal(false)} className="text-gray-400 hover:text-gray-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="p-6 overflow-y-auto max-h-[60vh]">
                <div className="space-y-3">
                  {epiVaccines.map((vaccine, i) => {
                    const given = selectedRecord.schedule?.find(s => s.vaccine_name === vaccine.name);
                    return (
                      <div 
                        key={i} 
                        className={`flex items-center justify-between p-3 rounded-lg border ${given ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${given ? 'bg-green-500 text-white' : 'bg-gray-300 text-gray-600'}`}>
                            {given ? (
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            ) : (
                              <span className="text-xs font-bold">{i + 1}</span>
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{vaccine.name}</p>
                            <p className="text-xs text-gray-500">{vaccine.fullName} {vaccine.note ? `- ${vaccine.note}` : ''}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          {given ? (
                            <span className="text-sm text-green-600 font-medium">{given.date_given}</span>
                          ) : (
                            <span className="text-sm text-gray-400">Pending</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ImmunizationPage;
