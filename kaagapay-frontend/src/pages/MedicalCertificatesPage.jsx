import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { medicalCertificateService } from '../services';

const MedicalCertificatesPage = () => {
  const { user } = useAuth();
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statistics, setStatistics] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedCertificate, setSelectedCertificate] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    status: '',
    type: '',
    rhu: user?.rhu_assigned || '',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [editMode, setEditMode] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const certificateTypes = [
    { value: 'medical_certificate', label: 'Medical Certificate' },
    { value: 'fit_to_work', label: 'Fit to Work' },
    { value: 'medical_abstract', label: 'Medical Abstract' },
    { value: 'health_certificate', label: 'Health Certificate' },
    { value: 'dental_certificate', label: 'Dental Certificate' },
    { value: 'disability_certificate', label: 'Disability Certificate' },
    { value: 'death_certificate', label: 'Death Certificate' },
  ];

  const certificatePurposes = [
    'Employment',
    'School Enrollment',
    'Travel',
    'Legal/Court',
    'Insurance',
    'Sports/Physical Activity',
    'Medical Leave',
    'Other'
  ];

  const [formData, setFormData] = useState({
    patient_name: '',
    patient_id: '',
    date_of_birth: '',
    gender: '',
    address: '',
    contact_number: '',
    certificate_type: 'medical_certificate',
    purpose: '',
    examination_date: new Date().toISOString().split('T')[0],
    findings: '',
    diagnosis: '',
    recommendations: '',
    restrictions: '',
    valid_from: new Date().toISOString().split('T')[0],
    valid_until: '',
    fit_to_work: null,
    return_to_work_date: '',
    sick_leave_days: '',
    physician_name: user?.name || '',
    physician_license_no: '',
    notes: '',
    status: 'draft',
    rhu_assigned: user?.rhu_assigned || 'RHU1',
  });

  const isStaffOrAdmin = ['staff', 'admin', 'super_admin'].includes(user?.role);
  const isAdmin = ['admin', 'super_admin'].includes(user?.role);
  const isMHO = user?.role === 'admin'; // Medical/Health Officer

  const fetchCertificates = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        per_page: 15,
        search: searchTerm || undefined,
        ...filters,
      };

      const response = await medicalCertificateService.getAll(params);
      setCertificates(response.data?.data?.data || response.data?.data || []);
      setTotalPages(response.data?.data?.last_page || 1);
    } catch (error) {
      console.error('Failed to fetch certificates:', error);
      setError('Failed to load certificates');
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm, filters]);

  const fetchStatistics = useCallback(async () => {
    try {
      const response = await medicalCertificateService.getStatistics?.({ rhu: filters.rhu }) || { data: { data: {} } };
      setStatistics(response.data?.data || null);
    } catch (error) {
      console.error('Failed to fetch statistics:', error);
    }
  }, [filters.rhu]);

  useEffect(() => {
    if (isStaffOrAdmin) {
      fetchCertificates();
      fetchStatistics();
    }
  }, [fetchCertificates, fetchStatistics, isStaffOrAdmin]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    // Auto-calculate valid_until based on certificate type
    if (name === 'certificate_type' && value === 'health_certificate') {
      const validFrom = new Date(formData.valid_from);
      validFrom.setFullYear(validFrom.getFullYear() + 1);
      setFormData(prev => ({
        ...prev,
        certificate_type: value,
        valid_until: validFrom.toISOString().split('T')[0],
      }));
    } else {
      setFormData(prev => ({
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
      patient_name: '',
      patient_id: '',
      date_of_birth: '',
      gender: '',
      address: '',
      contact_number: '',
      certificate_type: 'medical_certificate',
      purpose: '',
      examination_date: new Date().toISOString().split('T')[0],
      findings: '',
      diagnosis: '',
      recommendations: '',
      restrictions: '',
      valid_from: new Date().toISOString().split('T')[0],
      valid_until: '',
      fit_to_work: null,
      return_to_work_date: '',
      sick_leave_days: '',
      physician_name: user?.name || '',
      physician_license_no: '',
      notes: '',
      status: 'draft',
      rhu_assigned: user?.rhu_assigned || 'RHU1',
    });
    setEditMode(false);
    setSelectedCertificate(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (editMode && selectedCertificate) {
        await medicalCertificateService.update(selectedCertificate.id, formData);
        setSuccess('Certificate updated successfully');
      } else {
        await medicalCertificateService.create(formData);
        setSuccess('Certificate created successfully');
      }
      setShowModal(false);
      resetForm();
      fetchCertificates();
      fetchStatistics();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to save certificate');
    }
  };

  const handleEdit = (certificate) => {
    setSelectedCertificate(certificate);
    setFormData({
      patient_name: certificate.patient_name || '',
      patient_id: certificate.patient_id || '',
      date_of_birth: certificate.date_of_birth || '',
      gender: certificate.gender || '',
      address: certificate.address || '',
      contact_number: certificate.contact_number || '',
      certificate_type: certificate.certificate_type || 'medical_certificate',
      purpose: certificate.purpose || '',
      examination_date: certificate.examination_date || '',
      findings: certificate.findings || '',
      diagnosis: certificate.diagnosis || '',
      recommendations: certificate.recommendations || '',
      restrictions: certificate.restrictions || '',
      valid_from: certificate.valid_from || '',
      valid_until: certificate.valid_until || '',
      fit_to_work: certificate.fit_to_work,
      return_to_work_date: certificate.return_to_work_date || '',
      sick_leave_days: certificate.sick_leave_days || '',
      physician_name: certificate.physician_name || '',
      physician_license_no: certificate.physician_license_no || '',
      notes: certificate.notes || '',
      status: certificate.status || 'draft',
      rhu_assigned: certificate.rhu_assigned || user?.rhu_assigned || 'RHU1',
    });
    setEditMode(true);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this certificate?')) return;
    
    try {
      await medicalCertificateService.delete(id);
      setSuccess('Certificate deleted successfully');
      fetchCertificates();
      fetchStatistics();
    } catch (error) {
      setError('Failed to delete certificate');
    }
  };

  const handleSubmitForApproval = async (id) => {
    try {
      await medicalCertificateService.submitForApproval(id);
      setSuccess('Certificate submitted for approval');
      fetchCertificates();
    } catch (error) {
      setError('Failed to submit for approval');
    }
  };

  const handleApprove = async (id) => {
    try {
      await medicalCertificateService.approve(id);
      setSuccess('Certificate approved');
      fetchCertificates();
      fetchStatistics();
    } catch (error) {
      setError('Failed to approve certificate');
    }
  };

  const handleReject = async (id, reason) => {
    try {
      await medicalCertificateService.reject(id, { reason });
      setSuccess('Certificate rejected');
      fetchCertificates();
      fetchStatistics();
    } catch (error) {
      setError('Failed to reject certificate');
    }
  };

  const handleIssue = async (id) => {
    try {
      await medicalCertificateService.issue(id);
      setSuccess('Certificate issued successfully');
      fetchCertificates();
      fetchStatistics();
    } catch (error) {
      setError('Failed to issue certificate');
    }
  };

  const handleDownloadPdf = async (id) => {
    try {
      const response = await medicalCertificateService.downloadPdf(id);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `certificate_${id}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      setError('Failed to download PDF');
    }
  };

  const handleViewDetails = (certificate) => {
    setSelectedCertificate(certificate);
    setShowDetailsModal(true);
  };

  const getCertificateTypeLabel = (type) => {
    const found = certificateTypes.find(t => t.value === type);
    return found ? found.label : type;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'pending_approval': return 'bg-yellow-100 text-yellow-800';
      case 'approved': return 'bg-blue-100 text-blue-800';
      case 'issued': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'expired': return 'bg-gray-100 text-gray-500';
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
          <h1 className="text-2xl font-bold text-gray-900">Medical Certificates</h1>
          <p className="text-gray-500 mt-1">Issue and manage medical certificates</p>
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
          New Certificate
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
                <p className="text-sm text-gray-500">Total</p>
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
              <div className="p-3 bg-blue-100 rounded-lg">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Approved</p>
                <p className="text-2xl font-bold text-blue-600">{statistics.approved || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-green-100 rounded-lg">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-500">Issued</p>
                <p className="text-2xl font-bold text-green-600">{statistics.issued || 0}</p>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
              name="type"
              value={filters.type}
              onChange={handleFilterChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Types</option>
              {certificateTypes.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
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
              <option value="draft">Draft</option>
              <option value="pending_approval">Pending Approval</option>
              <option value="approved">Approved</option>
              <option value="issued">Issued</option>
              <option value="rejected">Rejected</option>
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Patient</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Purpose</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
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
              ) : certificates.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                    No certificates found
                  </td>
                </tr>
              ) : (
                certificates.map((cert) => (
                  <tr key={cert.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{cert.patient_name}</div>
                      <div className="text-sm text-gray-500">{cert.contact_number}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {getCertificateTypeLabel(cert.certificate_type)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {cert.purpose}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(cert.status)}`}>
                        {cert.status?.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {cert.examination_date}
                    </td>
                    <td className="px-6 py-4 text-right space-x-1">
                      <button
                        onClick={() => handleViewDetails(cert)}
                        className="text-blue-600 hover:text-blue-800"
                        title="View Details"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>
                      {cert.status === 'draft' && (
                        <button
                          onClick={() => handleSubmitForApproval(cert.id)}
                          className="text-green-600 hover:text-green-800"
                          title="Submit for Approval"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </button>
                      )}
                      {cert.status === 'pending_approval' && isMHO && (
                        <button
                          onClick={() => handleApprove(cert.id)}
                          className="text-green-600 hover:text-green-800"
                          title="Approve"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </button>
                      )}
                      {(cert.status === 'approved' || cert.status === 'issued') && (
                        <button
                          onClick={() => handleDownloadPdf(cert.id)}
                          className="text-purple-600 hover:text-purple-800"
                          title="Download PDF"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        </button>
                      )}
                      {(cert.status === 'draft' || cert.status === 'rejected') && (
                        <button
                          onClick={() => handleEdit(cert)}
                          className="text-yellow-600 hover:text-yellow-800"
                          title="Edit"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                      )}
                      {cert.status === 'draft' && (
                        <button
                          onClick={() => handleDelete(cert.id)}
                          className="text-red-600 hover:text-red-800"
                          title="Delete"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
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
            <div className="relative bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
              <div className="px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
                <h3 className="text-lg font-semibold text-gray-900">
                  {editMode ? 'Edit Certificate' : 'New Medical Certificate'}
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
                      <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                      <select name="gender" value={formData.gender} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg">
                        <option value="">Select</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                      <input type="text" name="address" value={formData.address} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Contact</label>
                      <input type="text" name="contact_number" value={formData.contact_number} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                  </div>
                </div>

                {/* Certificate Details */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 mb-4">Certificate Details</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
                      <select name="certificate_type" value={formData.certificate_type} onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-200 rounded-lg">
                        {certificateTypes.map(t => (
                          <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Purpose</label>
                      <select name="purpose" value={formData.purpose} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg">
                        <option value="">Select Purpose</option>
                        {certificatePurposes.map(p => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Exam Date *</label>
                      <input type="date" name="examination_date" value={formData.examination_date} onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                  </div>
                </div>

                {/* Medical Findings */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 mb-4">Examination & Findings</h4>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Findings</label>
                      <textarea name="findings" value={formData.findings} onChange={handleInputChange} rows={3} className="w-full px-4 py-2 border border-gray-200 rounded-lg" placeholder="Physical examination findings..." />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Diagnosis</label>
                      <input type="text" name="diagnosis" value={formData.diagnosis} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Recommendations</label>
                      <textarea name="recommendations" value={formData.recommendations} onChange={handleInputChange} rows={2} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                  </div>
                </div>

                {/* Fit to Work Section */}
                {formData.certificate_type === 'fit_to_work' && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 mb-4">Fit to Work Assessment</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Fit to Work</label>
                        <select name="fit_to_work" value={formData.fit_to_work ?? ''} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg">
                          <option value="">Select</option>
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Return to Work Date</label>
                        <input type="date" name="return_to_work_date" value={formData.return_to_work_date} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Sick Leave Days</label>
                        <input type="number" name="sick_leave_days" value={formData.sick_leave_days} onChange={handleInputChange} min="0" className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                      </div>
                    </div>
                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Restrictions</label>
                      <textarea name="restrictions" value={formData.restrictions} onChange={handleInputChange} rows={2} className="w-full px-4 py-2 border border-gray-200 rounded-lg" placeholder="Work restrictions, if any..." />
                    </div>
                  </div>
                )}

                {/* Validity */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 mb-4">Validity</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Valid From</label>
                      <input type="date" name="valid_from" value={formData.valid_from} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Valid Until</label>
                      <input type="date" name="valid_until" value={formData.valid_until} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Physician License No.</label>
                      <input type="text" name="physician_license_no" value={formData.physician_license_no} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                  <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">{editMode ? 'Update' : 'Save Draft'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {showDetailsModal && selectedCertificate && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="fixed inset-0 bg-black/50" onClick={() => setShowDetailsModal(false)} />
            <div className="relative bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{getCertificateTypeLabel(selectedCertificate.certificate_type)}</h3>
                  <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${getStatusColor(selectedCertificate.status)}`}>
                    {selectedCertificate.status?.replace('_', ' ')}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {(selectedCertificate.status === 'approved' || selectedCertificate.status === 'issued') && (
                    <button
                      onClick={() => handleDownloadPdf(selectedCertificate.id)}
                      className="px-3 py-1.5 text-sm text-purple-600 border border-purple-200 rounded-lg hover:bg-purple-50"
                    >
                      Download PDF
                    </button>
                  )}
                  <button onClick={() => setShowDetailsModal(false)} className="text-gray-400 hover:text-gray-600">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
              <div className="p-6 space-y-6">
                {/* Patient */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Patient</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Name</p>
                      <p className="font-medium">{selectedCertificate.patient_name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Date of Birth</p>
                      <p className="font-medium">{selectedCertificate.date_of_birth || 'N/A'}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-sm text-gray-500">Address</p>
                      <p className="font-medium">{selectedCertificate.address || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                {/* Certificate Info */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Certificate</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Purpose</p>
                      <p className="font-medium">{selectedCertificate.purpose || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Examination Date</p>
                      <p className="font-medium">{selectedCertificate.examination_date}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Valid From</p>
                      <p className="font-medium">{selectedCertificate.valid_from || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Valid Until</p>
                      <p className="font-medium">{selectedCertificate.valid_until || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                {/* Findings */}
                {(selectedCertificate.findings || selectedCertificate.diagnosis) && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Medical Details</h4>
                    {selectedCertificate.findings && (
                      <div className="mb-3">
                        <p className="text-sm text-gray-500">Findings</p>
                        <p className="font-medium">{selectedCertificate.findings}</p>
                      </div>
                    )}
                    {selectedCertificate.diagnosis && (
                      <div className="mb-3">
                        <p className="text-sm text-gray-500">Diagnosis</p>
                        <p className="font-medium">{selectedCertificate.diagnosis}</p>
                      </div>
                    )}
                    {selectedCertificate.recommendations && (
                      <div>
                        <p className="text-sm text-gray-500">Recommendations</p>
                        <p className="font-medium">{selectedCertificate.recommendations}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Physician */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Physician</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Name</p>
                      <p className="font-medium">{selectedCertificate.physician_name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">License No.</p>
                      <p className="font-medium">{selectedCertificate.physician_license_no || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                {selectedCertificate.status === 'pending_approval' && isMHO && (
                  <div className="pt-4 border-t border-gray-100">
                    <h4 className="text-sm font-semibold text-gray-900 mb-3">Approval Actions</h4>
                    <div className="flex gap-2">
                      <button
                        onClick={() => { handleApprove(selectedCertificate.id); setShowDetailsModal(false); }}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => {
                          const reason = prompt('Enter rejection reason:');
                          if (reason) {
                            handleReject(selectedCertificate.id, reason);
                            setShowDetailsModal(false);
                          }
                        }}
                        className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}

                {selectedCertificate.status === 'approved' && (
                  <div className="pt-4 border-t border-gray-100">
                    <button
                      onClick={() => { handleIssue(selectedCertificate.id); setShowDetailsModal(false); }}
                      className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                    >
                      Issue Certificate
                    </button>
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

export default MedicalCertificatesPage;
