import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { prescriptionService } from '../services';

const PrescriptionsPage = () => {
  const { user } = useAuth();
  const [prescriptions, setprescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, draft, issued, dispensed
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 10;
  
  const [formData, setFormData] = useState({
    patient_name: '',
    diagnosis: '',
    medications: [{ name: '', dosage: '', instructions: '', quantity: '' }],
    notes: ''
  });
  
  const isStaffOrAdmin = ['staff', 'admin', 'super_admin'].includes(user?.role);

  const fetchPrescriptions = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        per_page: itemsPerPage,
        search: searchTerm,
        status: filter !== 'all' ? filter : undefined
      };
      
      const response = await prescriptionService.getAll(params);
      setprescriptions(response.data?.prescriptions?.data || response.data?.prescriptions || []);
      setTotalPages(response.data?.prescriptions?.last_page || 1);
    } catch (error) {
      console.error('Failed to fetch prescriptions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddMedication = () => {
    setFormData(prev => ({
      ...prev,
      medications: [...prev.medications, { name: '', dosage: '', instructions: '', quantity: '' }]
    }));
  };

  const handleRemoveMedication = (index) => {
    setFormData(prev => ({
      ...prev,
      medications: prev.medications.filter((_, i) => i !== index)
    }));
  };

  const handleMedicationChange = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      medications: prev.medications.map((med, i) => 
        i === index ? { ...med, [field]: value } : med
      )
    }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCreatePrescription = async (e) => {
    e.preventDefault();
    try {
      await prescriptionService.create(formData);
      setShowModal(false);
      setFormData({
        patient_name: '',
        diagnosis: '',
        medications: [{ name: '', dosage: '', instructions: '', quantity: '' }],
        notes: ''
      });
      fetchPrescriptions();
    } catch (error) {
      console.error('Failed to create prescription:', error);
      alert('Failed to create prescription');
    }
  };

  const handleDownload = async (id) => {
    try {
      // Modern browser print-to-PDF approach
      const prescription = prescriptions.find(p => p.id === id);
      if (!prescription) return;

      // Create a new window with prescription content
      const printWindow = window.open('', '_blank');
      printWindow.document.write(`
        <html>
          <head>
            <title>Prescription #${prescription.id}</title>
            <style>
              body { font-family: Arial, sans-serif; padding: 40px; }
              .header { text-align: center; border-bottom: 2px solid #10b981; padding-bottom: 20px; margin-bottom: 20px; }
              .header h1 { color: #10b981; margin: 0; }
              .section { margin: 20px 0; }
              .label { font-weight: bold; color: #374151; }
              table { width: 100%; border-collapse: collapse; margin: 15px 0; }
              th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
              th { background-color: #10b981; color: white; }
              .footer { margin-top: 40px; border-top: 1px solid #ddd; padding-top: 20px; }
              .signature { margin-top: 60px; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>🏥 KAAGAPAY Health System</h1>
              <p>Electronic Prescription (E-Reseta)</p>
            </div>
            <div class="section">
              <p><span class="label">Prescription No:</span> ${prescription.id}</p>
              <p><span class="label">Date:</span> ${new Date(prescription.prescribed_date || Date.now()).toLocaleDateString()}</p>
              <p><span class="label">Patient Name:</span> ${prescription.patient_name}</p>
              <p><span class="label">Diagnosis:</span> ${prescription.diagnosis || 'N/A'}</p>
            </div>
            <div class="section">
              <h3>Medications</h3>
              <table>
                <thead>
                  <tr>
                    <th>Medicine</th>
                    <th>Dosage</th>
                    <th>Instructions</th>
                    <th>Quantity</th>
                  </tr>
                </thead>
                <tbody>
                  ${prescription.medications?.map(med => `
                    <tr>
                      <td>${med.name}</td>
                      <td>${med.dosage}</td>
                      <td>${med.instructions}</td>
                      <td>${med.quantity || 'N/A'}</td>
                    </tr>
                  `).join('') || '<tr><td colspan="4">No medications listed</td></tr>'}
                </tbody>
              </table>
            </div>
            ${prescription.notes ? `
              <div class="section">
                <p><span class="label">Additional Notes:</span></p>
                <p>${prescription.notes}</p>
              </div>
            ` : ''}
            <div class="footer">
              <div class="signature">
                <p><span class="label">Prescribed by:</span> ${prescription.doctor_name || user?.name}</p>
                <p><span class="label">RHU:</span> ${prescription.rhu_assigned || 'N/A'}</p>
                <p style="margin-top: 40px;">_______________________</p>
                <p>Doctor's Signature</p>
              </div>
            </div>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => printWindow.print(), 250);
    } catch (error) {
      console.error('Failed to download prescription:', error);
      alert('Failed to generate PDF');
    }
  };

  const handleIssue = async (id) => {
    try {
      await prescriptionService.issue(id);
      fetchPrescriptions();
    } catch (error) {
      console.error('Failed to issue prescription:', error);
    }
  };

  const handleDispense = async (id) => {
    try {
      await prescriptionService.dispense(id, { dispensed_by: user?.name });
      fetchPrescriptions();
    } catch (error) {
      console.error('Failed to dispense prescription:', error);
    }
  };

  useEffect(() => {
    fetchPrescriptions();
  }, [filter, currentPage, searchTerm]);

  return (
    <div className="p-4">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
          💊 E-Prescriptions (E-Reseta)
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {isStaffOrAdmin 
            ? 'Manage and issue electronic prescriptions for patients' 
            : 'View your prescriptions and medical instructions'
          }
        </p>
      </div>

      {/* Search and Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 mb-6">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 mb-3">
          <input
            type="text"
            placeholder="Search by patient name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
          />
          {isStaffOrAdmin && (
            <button
              onClick={() => setShowModal(true)}
              className="px-4 py-2 bg-emerald-500 text-white rounded-lg font-medium hover:bg-emerald-600 transition whitespace-nowrap"
            >
              + New Prescription
            </button>
          )}
        </div>
        <div className="flex gap-2 flex-wrap">
          {['all', 'draft', 'issued', 'dispensed'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                filter === status
                  ? 'bg-emerald-500 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
          <p className="mt-2 text-gray-600 dark:text-gray-400">Loading prescriptions...</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {prescriptions.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center">
              <div className="text-6xl mb-4">💊</div>
              <p className="text-gray-600 dark:text-gray-400">No prescriptions found</p>
            </div>
          ) : (
            prescriptions.map((prescription) => (
              <div
                key={prescription.id}
                className="bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-md transition p-5"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <h3 className="font-bold text-lg text-gray-800 dark:text-white">
                        Prescription #{prescription.id}
                      </h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        prescription.status === 'dispensed' ? 'bg-green-100 text-green-800' :
                        prescription.status === 'issued' ? 'bg-blue-100 text-blue-800' :
                        prescription.status === 'draft' ? 'bg-gray-100 text-gray-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {prescription.status || 'draft'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-gray-600 dark:text-gray-400">
                          <span className="font-semibold">Patient:</span> {prescription.patient_name || 'N/A'}
                        </p>
                        <p className="text-gray-600 dark:text-gray-400">
                          <span className="font-semibold">Doctor:</span> {prescription.doctor_name || 'N/A'}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-600 dark:text-gray-400">
                          <span className="font-semibold">Date:</span>{' '}
                          {new Date(prescription.prescribed_date || Date.now()).toLocaleDateString()}
                        </p>
                        <p className="text-gray-600 dark:text-gray-400">
                          <span className="font-semibold">RHU:</span> {prescription.rhu_assigned || 'N/A'}
                        </p>
                      </div>
                    </div>
                    {prescription.medications && prescription.medications.length > 0 && (
                      <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-700 rounded">
                        <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">MEDICATIONS:</p>
                        <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                          {prescription.medications.map((med, idx) => (
                            <li key={idx}>• {med.name} - {med.dosage} ({med.instructions})</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-2 ml-4">
                    <button
                      onClick={() => handleDownload(prescription.id)}
                      className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 transition whitespace-nowrap"
                    >
                      📄 Download PDF
                    </button>
                    {isStaffOrAdmin && prescription.status === 'draft' && (
                      <button
                        onClick={() => handleIssue(prescription.id)}
                        className="px-4 py-2 bg-emerald-500 text-white rounded-lg text-sm font-medium hover:bg-emerald-600 transition"
                      >
                        Issue
                      </button>
                    )}
                    {isStaffOrAdmin && prescription.status === 'issued' && (
                      <button
                        onClick={() => handleDispense(prescription.id)}
                        className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-medium hover:bg-green-600 transition"
                      >
                        Dispense
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}

          {/* Pagination */}
          {totalPages > 1 && (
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
      )}

      {/* Create Prescription Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-white">
              Create New Prescription
            </h2>
            <form onSubmit={handleCreatePrescription} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Patient Name *
                  </label>
                  <input
                    type="text"
                    name="patient_name"
                    value={formData.patient_name}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Diagnosis *
                  </label>
                  <input
                    type="text"
                    name="diagnosis"
                    value={formData.diagnosis}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g., Hypertension"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Medications *
                  </label>
                  <button
                    type="button"
                    onClick={handleAddMedication}
                    className="text-sm text-emerald-500 hover:text-emerald-600 font-medium"
                  >
                    + Add Medication
                  </button>
                </div>
                <div className="space-y-3">
                  {formData.medications.map((med, index) => (
                    <div key={index} className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <input
                          type="text"
                          placeholder="Medicine name *"
                          value={med.name}
                          onChange={(e) => handleMedicationChange(index, 'name', e.target.value)}
                          required
                          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                        />
                        <input
                          type="text"
                          placeholder="Dosage (e.g., 500mg) *"
                          value={med.dosage}
                          onChange={(e) => handleMedicationChange(index, 'dosage', e.target.value)}
                          required
                          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                        />
                        <input
                          type="text"
                          placeholder="Instructions (e.g., Take 2x daily) *"
                          value={med.instructions}
                          onChange={(e) => handleMedicationChange(index, 'instructions', e.target.value)}
                          required
                          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                        />
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Quantity"
                            value={med.quantity}
                            onChange={(e) => handleMedicationChange(index, 'quantity', e.target.value)}
                            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                          />
                          {formData.medications.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMedication(index)}
                              className="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Additional Notes
                </label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  rows="3"
                  placeholder="Any special instructions or notes..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-800 dark:text-white rounded-lg hover:bg-gray-400 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition"
                >
                  Create Prescription
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PrescriptionsPage;
