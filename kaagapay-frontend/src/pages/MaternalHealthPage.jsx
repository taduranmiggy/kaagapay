import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { prenatalService } from '../services';

const MaternalHealthPage = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statistics, setStatistics] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showVisitModal, setShowVisitModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [highRiskList, setHighRiskList] = useState([]);
  const [showHighRiskModal, setShowHighRiskModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    status: '',
    trimester: '',
    risk_level: '',
    rhu: user?.rhu_assigned || '',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [editMode, setEditMode] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('records');

  const [formData, setFormData] = useState({
    patient_id: '',
    patient_name: '',
    date_of_birth: '',
    address: '',
    contact_number: '',
    emergency_contact: '',
    lmp: '', // Last Menstrual Period
    edc: '', // Expected Date of Confinement
    gravida: 1,
    para: 0,
    abortion: 0,
    blood_type: '',
    rh_factor: '',
    pre_pregnancy_weight: '',
    height: '',
    husband_name: '',
    husband_occupation: '',
    occupation: '',
    risk_factors: [],
    medical_history: '',
    obstetric_history: '',
    status: 'active',
    rhu_assigned: user?.rhu_assigned || 'RHU1',
  });

  const [visitData, setVisitData] = useState({
    visit_date: new Date().toISOString().split('T')[0],
    visit_number: 1,
    aog: '',
    weight: '',
    blood_pressure: '',
    fundal_height: '',
    fetal_heart_rate: '',
    presentation: '',
    edema: 'none',
    urine_protein: '',
    urine_sugar: '',
    hemoglobin: '',
    tetanus_toxoid: '',
    iron_folic_acid: false,
    complaints: '',
    findings: '',
    recommendations: '',
    next_visit_date: '',
    attended_by: user?.name || '',
  });

  const isStaffOrAdmin = ['staff', 'admin', 'super_admin'].includes(user?.role);

  const riskFactors = [
    'Advanced Maternal Age (>35)',
    'Teenage Pregnancy (<18)',
    'Previous C-Section',
    'Previous Miscarriage',
    'Hypertension',
    'Diabetes',
    'Heart Disease',
    'Anemia',
    'Multiple Pregnancy',
    'Rh Incompatibility',
    'Previous Preterm Birth',
    'Grand Multipara (>5)',
    'Previous Stillbirth',
    'Placenta Previa',
    'Pre-eclampsia History',
  ];

  const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  const fetchRecords = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        per_page: 15,
        search: searchTerm || undefined,
        ...filters,
      };

      const response = await prenatalService.getAll(params);
      setRecords(response.data?.data?.data || response.data?.data || []);
      setTotalPages(response.data?.data?.last_page || 1);
    } catch (error) {
      console.error('Failed to fetch prenatal records:', error);
      setError('Failed to load maternal health records');
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm, filters]);

  const fetchStatistics = useCallback(async () => {
    try {
      const response = await prenatalService.getStatistics({ rhu: filters.rhu });
      setStatistics(response.data?.data || null);
    } catch (error) {
      console.error('Failed to fetch statistics:', error);
    }
  }, [filters.rhu]);

  const fetchHighRisk = useCallback(async () => {
    try {
      const response = await prenatalService.getHighRisk({ rhu: filters.rhu });
      setHighRiskList(response.data?.data || []);
    } catch (error) {
      console.error('Failed to fetch high risk:', error);
    }
  }, [filters.rhu]);

  useEffect(() => {
    if (isStaffOrAdmin) {
      fetchRecords();
      fetchStatistics();
      fetchHighRisk();
    }
  }, [fetchRecords, fetchStatistics, fetchHighRisk, isStaffOrAdmin]);

  const calculateEDC = (lmp) => {
    if (!lmp) return '';
    const lmpDate = new Date(lmp);
    // Naegele's Rule: LMP + 1 year - 3 months + 7 days
    lmpDate.setFullYear(lmpDate.getFullYear() + 1);
    lmpDate.setMonth(lmpDate.getMonth() - 3);
    lmpDate.setDate(lmpDate.getDate() + 7);
    return lmpDate.toISOString().split('T')[0];
  };

  const calculateAOG = (lmp) => {
    if (!lmp) return { weeks: 0, days: 0 };
    const lmpDate = new Date(lmp);
    const today = new Date();
    const diffTime = Math.abs(today - lmpDate);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const weeks = Math.floor(diffDays / 7);
    const days = diffDays % 7;
    return { weeks, days, totalWeeks: weeks + (days / 7) };
  };

  const getTrimester = (aogWeeks) => {
    if (aogWeeks < 14) return { label: '1st Trimester', color: 'bg-blue-100 text-blue-800' };
    if (aogWeeks < 28) return { label: '2nd Trimester', color: 'bg-green-100 text-green-800' };
    return { label: '3rd Trimester', color: 'bg-purple-100 text-purple-800' };
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (name === 'lmp') {
      const edc = calculateEDC(value);
      setFormData(prev => ({
        ...prev,
        lmp: value,
        edc: edc,
      }));
    } else if (name === 'risk_factors') {
      const currentRisks = formData.risk_factors || [];
      const newRisks = checked 
        ? [...currentRisks, value]
        : currentRisks.filter(r => r !== value);
      setFormData(prev => ({
        ...prev,
        risk_factors: newRisks,
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value,
      }));
    }
  };

  const handleVisitInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setVisitData(prev => ({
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
      patient_id: '',
      patient_name: '',
      date_of_birth: '',
      address: '',
      contact_number: '',
      emergency_contact: '',
      lmp: '',
      edc: '',
      gravida: 1,
      para: 0,
      abortion: 0,
      blood_type: '',
      rh_factor: '',
      pre_pregnancy_weight: '',
      height: '',
      husband_name: '',
      husband_occupation: '',
      occupation: '',
      risk_factors: [],
      medical_history: '',
      obstetric_history: '',
      status: 'active',
      rhu_assigned: user?.rhu_assigned || 'RHU1',
    });
    setEditMode(false);
    setSelectedRecord(null);
  };

  const resetVisitForm = () => {
    setVisitData({
      visit_date: new Date().toISOString().split('T')[0],
      visit_number: 1,
      aog: '',
      weight: '',
      blood_pressure: '',
      fundal_height: '',
      fetal_heart_rate: '',
      presentation: '',
      edema: 'none',
      urine_protein: '',
      urine_sugar: '',
      hemoglobin: '',
      tetanus_toxoid: '',
      iron_folic_acid: false,
      complaints: '',
      findings: '',
      recommendations: '',
      next_visit_date: '',
      attended_by: user?.name || '',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (editMode && selectedRecord) {
        await prenatalService.update(selectedRecord.id, formData);
        setSuccess('Prenatal record updated successfully');
      } else {
        await prenatalService.create(formData);
        setSuccess('Prenatal record created successfully');
      }
      setShowModal(false);
      resetForm();
      fetchRecords();
      fetchStatistics();
      fetchHighRisk();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to save prenatal record');
    }
  };

  const handleVisitSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      await prenatalService.addVisit(selectedRecord.id, visitData);
      setSuccess('Prenatal visit recorded successfully');
      setShowVisitModal(false);
      resetVisitForm();
      fetchRecords();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to record prenatal visit');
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
      emergency_contact: record.emergency_contact || '',
      lmp: record.lmp || '',
      edc: record.edc || '',
      gravida: record.gravida || 1,
      para: record.para || 0,
      abortion: record.abortion || 0,
      blood_type: record.blood_type || '',
      rh_factor: record.rh_factor || '',
      pre_pregnancy_weight: record.pre_pregnancy_weight || '',
      height: record.height || '',
      husband_name: record.husband_name || '',
      husband_occupation: record.husband_occupation || '',
      occupation: record.occupation || '',
      risk_factors: record.risk_factors || [],
      medical_history: record.medical_history || '',
      obstetric_history: record.obstetric_history || '',
      status: record.status || 'active',
      rhu_assigned: record.rhu_assigned || user?.rhu_assigned || 'RHU1',
    });
    setEditMode(true);
    setShowModal(true);
  };

  const handleAddVisit = (record) => {
    setSelectedRecord(record);
    const aog = calculateAOG(record.lmp);
    setVisitData({
      ...visitData,
      visit_number: (record.visits?.length || 0) + 1,
      aog: `${aog.weeks} weeks ${aog.days} days`,
    });
    setShowVisitModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    
    try {
      await prenatalService.delete(id);
      setSuccess('Record deleted successfully');
      fetchRecords();
      fetchStatistics();
    } catch (error) {
      setError('Failed to delete record');
    }
  };

  const handleViewDetails = async (record) => {
    try {
      const response = await prenatalService.getVisits(record.id);
      setSelectedRecord({ ...record, visits: response.data?.data || [] });
      setShowDetailsModal(true);
    } catch (error) {
      setSelectedRecord(record);
      setShowDetailsModal(true);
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
          <h1 className="text-2xl font-bold text-gray-900">Maternal Health</h1>
          <p className="text-gray-500 mt-1">Prenatal care and pregnancy monitoring</p>
        </div>
        <div className="flex gap-2">
          {highRiskList.length > 0 && (
            <button
              onClick={() => setShowHighRiskModal(true)}
              className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              {highRiskList.length} High Risk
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
            New Prenatal Record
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
              <div className="p-3 bg-pink-100 rounded-lg">
                <svg className="w-6 h-6 text-pink-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Active Pregnancies</p>
                <p className="text-2xl font-bold text-gray-900">{statistics.active || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-100 rounded-lg">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">1st Trimester</p>
                <p className="text-2xl font-bold text-blue-600">{statistics.first_trimester || 0}</p>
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
                <p className="text-sm text-gray-500">2nd Trimester</p>
                <p className="text-2xl font-bold text-green-600">{statistics.second_trimester || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-purple-100 rounded-lg">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">3rd Trimester</p>
                <p className="text-2xl font-bold text-purple-600">{statistics.third_trimester || 0}</p>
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
                <p className="text-sm text-gray-500">High Risk</p>
                <p className="text-2xl font-bold text-red-600">{statistics.high_risk || highRiskList.length}</p>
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
              name="status"
              value={filters.status}
              onChange={handleFilterChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="delivered">Delivered</option>
              <option value="postpartum">Postpartum</option>
              <option value="miscarriage">Miscarriage</option>
            </select>
          </div>
          <div>
            <select
              name="trimester"
              value={filters.trimester}
              onChange={handleFilterChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Trimesters</option>
              <option value="1">1st Trimester</option>
              <option value="2">2nd Trimester</option>
              <option value="3">3rd Trimester</option>
            </select>
          </div>
          <div>
            <select
              name="risk_level"
              value={filters.risk_level}
              onChange={handleFilterChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Risk Levels</option>
              <option value="low">Low Risk</option>
              <option value="high">High Risk</option>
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">GP</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">AOG</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trimester</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">EDC</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Visits</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Risk</th>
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
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center text-gray-500">
                    No prenatal records found
                  </td>
                </tr>
              ) : (
                records.map((record) => {
                  const aog = calculateAOG(record.lmp);
                  const trimester = getTrimester(aog.weeks);
                  const isHighRisk = record.risk_factors?.length > 0;
                  
                  return (
                    <tr key={record.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{record.patient_name}</div>
                        <div className="text-sm text-gray-500">{record.contact_number}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        G{record.gravida}P{record.para}A{record.abortion}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        <span className="font-medium">{aog.weeks}w {aog.days}d</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${trimester.color}`}>
                          {trimester.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {record.edc}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {record.visits_count || record.visits?.length || 0} visits
                      </td>
                      <td className="px-6 py-4">
                        {isHighRisk ? (
                          <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800">
                            High Risk
                          </span>
                        ) : (
                          <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                            Low Risk
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button
                          onClick={() => handleAddVisit(record)}
                          className="text-green-600 hover:text-green-800"
                          title="Add Visit"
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
            <div className="relative bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
              <div className="px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
                <h3 className="text-lg font-semibold text-gray-900">
                  {editMode ? 'Edit Prenatal Record' : 'New Prenatal Record'}
                </h3>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                {/* Patient Information */}
                <div className="border-b border-gray-100 pb-4">
                  <h4 className="text-sm font-semibold text-gray-900 mb-3">Patient Information</h4>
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
                      <label className="block text-sm font-medium text-gray-700 mb-1">Husband's Name</label>
                      <input type="text" name="husband_name" value={formData.husband_name} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                    </div>
                  </div>
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                    <input type="text" name="address" value={formData.address} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" placeholder="Barangay, Municipality" />
                  </div>
                </div>

                {/* Obstetric Information */}
                <div className="border-b border-gray-100 pb-4">
                  <h4 className="text-sm font-semibold text-gray-900 mb-3">Obstetric Information</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">LMP *</label>
                      <input type="date" name="lmp" value={formData.lmp} onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">EDC (Auto)</label>
                      <input type="date" name="edc" value={formData.edc} readOnly className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Gravida</label>
                      <input type="number" name="gravida" value={formData.gravida} onChange={handleInputChange} min="1" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Para</label>
                      <input type="number" name="para" value={formData.para} onChange={handleInputChange} min="0" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Blood Type</label>
                      <select name="blood_type" value={formData.blood_type} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500">
                        <option value="">Select</option>
                        {bloodTypes.map(bt => <option key={bt} value={bt}>{bt}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Pre-Pregnancy Weight (kg)</label>
                      <input type="number" name="pre_pregnancy_weight" value={formData.pre_pregnancy_weight} onChange={handleInputChange} step="0.1" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Height (cm)</label>
                      <input type="number" name="height" value={formData.height} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                      <select name="status" value={formData.status} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500">
                        <option value="active">Active</option>
                        <option value="delivered">Delivered</option>
                        <option value="postpartum">Postpartum</option>
                        <option value="miscarriage">Miscarriage</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Risk Factors */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 mb-3">Risk Factors</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {riskFactors.map((risk, i) => (
                      <label key={i} className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 cursor-pointer">
                        <input
                          type="checkbox"
                          name="risk_factors"
                          value={risk}
                          checked={formData.risk_factors?.includes(risk)}
                          onChange={handleInputChange}
                          className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                        />
                        <span className="text-sm text-gray-700">{risk}</span>
                      </label>
                    ))}
                  </div>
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

      {/* Add Visit Modal */}
      {showVisitModal && selectedRecord && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="fixed inset-0 bg-black/50" onClick={() => setShowVisitModal(false)} />
            <div className="relative bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="px-6 py-4 border-b border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900">Add Prenatal Visit</h3>
                <p className="text-sm text-gray-500">{selectedRecord.patient_name} - Visit #{visitData.visit_number}</p>
              </div>
              <form onSubmit={handleVisitSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Visit Date *</label>
                    <input type="date" name="visit_date" value={visitData.visit_date} onChange={handleVisitInputChange} required className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">AOG</label>
                    <input type="text" name="aog" value={visitData.aog} onChange={handleVisitInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50" readOnly />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Weight (kg)</label>
                    <input type="number" name="weight" value={visitData.weight} onChange={handleVisitInputChange} step="0.1" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Blood Pressure</label>
                    <input type="text" name="blood_pressure" value={visitData.blood_pressure} onChange={handleVisitInputChange} placeholder="120/80" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Fundal Height (cm)</label>
                    <input type="number" name="fundal_height" value={visitData.fundal_height} onChange={handleVisitInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Fetal Heart Rate</label>
                    <input type="number" name="fetal_heart_rate" value={visitData.fetal_heart_rate} onChange={handleVisitInputChange} placeholder="120-160 bpm" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Presentation</label>
                    <select name="presentation" value={visitData.presentation} onChange={handleVisitInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500">
                      <option value="">Select</option>
                      <option value="cephalic">Cephalic</option>
                      <option value="breech">Breech</option>
                      <option value="transverse">Transverse</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Edema</label>
                    <select name="edema" value={visitData.edema} onChange={handleVisitInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500">
                      <option value="none">None</option>
                      <option value="mild">Mild (+)</option>
                      <option value="moderate">Moderate (++)</option>
                      <option value="severe">Severe (+++)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Hemoglobin (g/dL)</label>
                    <input type="number" name="hemoglobin" value={visitData.hemoglobin} onChange={handleVisitInputChange} step="0.1" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" name="iron_folic_acid" checked={visitData.iron_folic_acid} onChange={handleVisitInputChange} className="w-4 h-4 text-primary-600 border-gray-300 rounded" />
                    <span className="text-sm text-gray-700">Iron + Folic Acid Given</span>
                  </label>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Findings</label>
                  <textarea name="findings" value={visitData.findings} onChange={handleVisitInputChange} rows={2} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Recommendations</label>
                  <textarea name="recommendations" value={visitData.recommendations} onChange={handleVisitInputChange} rows={2} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Next Visit Date</label>
                  <input type="date" name="next_visit_date" value={visitData.next_visit_date} onChange={handleVisitInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500" />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                  <button type="button" onClick={() => setShowVisitModal(false)} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Save Visit</button>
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
            <div className="relative bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Prenatal Record Details</h3>
                  <p className="text-sm text-gray-500">{selectedRecord.patient_name}</p>
                </div>
                <button onClick={() => setShowDetailsModal(false)} className="text-gray-400 hover:text-gray-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="p-6">
                {/* Patient Info */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div>
                    <p className="text-sm text-gray-500">GP Status</p>
                    <p className="font-medium">G{selectedRecord.gravida}P{selectedRecord.para}A{selectedRecord.abortion}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">LMP</p>
                    <p className="font-medium">{selectedRecord.lmp}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">EDC</p>
                    <p className="font-medium">{selectedRecord.edc}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Blood Type</p>
                    <p className="font-medium">{selectedRecord.blood_type || 'N/A'}</p>
                  </div>
                </div>

                {/* Risk Factors */}
                {selectedRecord.risk_factors?.length > 0 && (
                  <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm font-medium text-red-800 mb-2">Risk Factors</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedRecord.risk_factors.map((risk, i) => (
                        <span key={i} className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800">
                          {risk}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Visits Timeline */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 mb-4">Prenatal Visits</h4>
                  {selectedRecord.visits?.length > 0 ? (
                    <div className="space-y-4">
                      {selectedRecord.visits.map((visit, i) => (
                        <div key={i} className="p-4 border border-gray-200 rounded-lg">
                          <div className="flex items-center justify-between mb-3">
                            <span className="font-medium text-gray-900">Visit #{visit.visit_number}</span>
                            <span className="text-sm text-gray-500">{visit.visit_date}</span>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                            <div><span className="text-gray-500">AOG:</span> {visit.aog}</div>
                            <div><span className="text-gray-500">Weight:</span> {visit.weight} kg</div>
                            <div><span className="text-gray-500">BP:</span> {visit.blood_pressure}</div>
                            <div><span className="text-gray-500">FHR:</span> {visit.fetal_heart_rate} bpm</div>
                          </div>
                          {visit.findings && <p className="mt-2 text-sm text-gray-600"><span className="font-medium">Findings:</span> {visit.findings}</p>}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-4">No visits recorded yet</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* High Risk Modal */}
      {showHighRiskModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="fixed inset-0 bg-black/50" onClick={() => setShowHighRiskModal(false)} />
            <div className="relative bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-red-50">
                <h3 className="text-lg font-semibold text-red-800">High Risk Pregnancies</h3>
                <button onClick={() => setShowHighRiskModal(false)} className="text-red-400 hover:text-red-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="overflow-y-auto max-h-[60vh]">
                {highRiskList.length === 0 ? (
                  <div className="p-6 text-center text-gray-500">No high risk pregnancies</div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {highRiskList.map((item, i) => (
                      <div key={i} className="p-4 hover:bg-red-50">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-gray-900">{item.patient_name}</span>
                          <span className="text-sm text-gray-500">EDC: {item.edc}</span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {item.risk_factors?.map((risk, j) => (
                            <span key={j} className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-red-100 text-red-800">
                              {risk}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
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

export default MaternalHealthPage;
