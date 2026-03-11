import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { consultationService } from '../services';
import { useWebSocket } from '../context/WebSocketContext';
import VideoCallComponent from '../components/VideoCallComponent';

const ConsultationsPage = () => {
  const { user } = useAuth();
  const { isConnected, subscribe } = useWebSocket();
  const [consultations, setConsultations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [showVideoCall, setShowVideoCall] = useState(false);
  const [activeConsultation, setActiveConsultation] = useState(null);
  const [formData, setFormData] = useState({
    consultation_type: 'in-person',
    chief_complaint: '',
    scheduled_date: '',
    scheduled_time: '',
    notes: ''
  });
  
  const isStaffOrAdmin = ['staff', 'admin', 'super_admin'].includes(user?.role);
  const itemsPerPage = 10;

  const fetchConsultations = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        per_page: itemsPerPage,
        search: searchTerm,
        status: filter !== 'all' ? filter : undefined
      };
      
      const response = await consultationService.getAll(params);
      setConsultations(response.data?.consultations?.data || response.data?.consultations || []);
      setTotalPages(response.data?.consultations?.last_page || 1);
    } catch (error) {
      console.error('Failed to fetch consultations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddConsultation = async (e) => {
    e.preventDefault();
    try {
      await consultationService.create(formData);
      setShowModal(false);
      setFormData({
        consultation_type: 'in-person',
        chief_complaint: '',
        scheduled_date: '',
        scheduled_time: '',
        notes: ''
      });
      fetchConsultations();
    } catch (error) {
      console.error('Failed to create consultation:', error);
      alert('Failed to create consultation request');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleStartConsultation = async (id) => {
    try {
      await consultationService.start(id);
      fetchConsultations();
    } catch (error) {
      console.error('Failed to start consultation:', error);
    }
  };

  const handleAssignNurse = async (id) => {
    try {
      await consultationService.assignNurse(id);
      alert('Nurse assigned successfully');
      fetchConsultations();
    } catch (error) {
      console.error('Failed to assign nurse:', error);
      alert('Failed to assign nurse');
    }
  };

  const handleCompleteTriage = async (id) => {
    const triageNotes = prompt('Enter triage notes:');
    if (!triageNotes) return;
    
    try {
      await consultationService.completeTriage(id, { triage_notes: triageNotes });
      alert('Triage completed successfully');
      fetchConsultations();
    } catch (error) {
      console.error('Failed to complete triage:', error);
      alert('Failed to complete triage');
    }
  };

  const handleViewDetails = (consultation) => {
    // Navigate to consultation details page
    alert(`View consultation details for ID: ${consultation.id} (to be implemented)`);
  };

  const handleStartVideoCall = (consultation) => {
    setActiveConsultation(consultation);
    setShowVideoCall(true);
  };

  const handleVideoCallEnd = () => {
    setShowVideoCall(false);
    setActiveConsultation(null);
    fetchConsultations(); // Refresh to update statuses
  };

  useEffect(() => {
    fetchConsultations();
  }, [filter, currentPage, searchTerm]);

  // WebSocket real-time updates
  useEffect(() => {
    if (!isConnected) return;

    // Subscribe to consultation updates
    const unsubscribeConsultationUpdate = subscribe('consultation_update', (data) => {
      console.log('Consultation update received:', data);
      fetchConsultations(); // Refresh consultation list
    });

    const unsubscribeConsultationNew = subscribe('consultation_new', (data) => {
      console.log('New consultation:', data);
      fetchConsultations(); // Refresh consultation list
    });

    const unsubscribeConsultationStatus = subscribe('consultation_status_change', (data) => {
      console.log('Consultation status changed:', data);
      fetchConsultations(); // Refresh consultation list
    });

    return () => {
      unsubscribeConsultationUpdate();
      unsubscribeConsultationNew();
      unsubscribeConsultationStatus();
    };
  }, [isConnected, subscribe]);

  return (
    <div className="p-4">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
          Consultations & Telemedicine
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {isStaffOrAdmin 
            ? 'Manage patient consultations and telemedicine sessions' 
            : 'View your consultation history and schedule new appointments'
          }
        </p>
      </div>

      {/* Search and Filter Bar */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-3 mb-3">
          <input
            type="text"
            placeholder="Search by patient name or complaint..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
          />
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 bg-emerald-500 text-white rounded-lg font-medium hover:bg-emerald-600 transition whitespace-nowrap"
          >
            + New Consultation
          </button>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              filter === 'all'
                ? 'bg-emerald-500 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFilter('pending')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              filter === 'pending'
                ? 'bg-emerald-500 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200'
            }`}
          >
            Pending
          </button>
          <button
            onClick={() => setFilter('ongoing')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              filter === 'ongoing'
                ? 'bg-emerald-500 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200'
            }`}
          >
            Ongoing
          </button>
          <button
            onClick={() => setFilter('completed')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              filter === 'completed'
                ? 'bg-emerald-500 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200'
            }`}
          >
            Completed
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
          <p className="mt-2 text-gray-600 dark:text-gray-400">Loading consultations...</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {consultations.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center">
              <div className="text-gray-400 mb-4">
                <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <p className="text-gray-600 dark:text-gray-400">No consultations found</p>
            </div>
          ) : (
            consultations.map((consultation) => (
              <div
                key={consultation.id}
                className="bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-md transition p-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-gray-800 dark:text-white">
                        {consultation.consultation_type === 'telemedicine' ? '📹' : '🩺'}{' '}
                        {consultation.patient_name || 'Patient'}
                      </h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        consultation.status === 'completed' ? 'bg-gray-100 text-gray-800' :
                        consultation.status === 'ongoing' ? 'bg-green-100 text-green-800' :
                        consultation.status === 'nurse_review' ? 'bg-blue-100 text-blue-800' :
                        consultation.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {consultation.status === 'nurse_review' ? 'Nurse Review' : consultation.status || 'scheduled'}
                      </span>
                      {consultation.nurse_name && (
                        <span className="text-xs text-gray-600 dark:text-gray-400">
                          👩‍⚕️ Nurse: {consultation.nurse_name}
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                      <p>
                        <span className="font-medium">Type:</span>{' '}
                        {consultation.consultation_type === 'telemedicine' ? 'Telemedicine' : 'In-Person'}
                      </p>
                      <p>
                        <span className="font-medium">Date:</span>{' '}
                        {new Date(consultation.scheduled_date || Date.now()).toLocaleDateString()}
                      </p>
                      {isStaffOrAdmin && consultation.chief_complaint && (
                        <p>
                          <span className="font-medium">Chief Complaint:</span> {consultation.chief_complaint}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => handleViewDetails(consultation)}
                      className="px-4 py-2 bg-emerald-500 text-white rounded-lg text-sm font-medium hover:bg-emerald-600 transition"
                    >
                      View Details
                    </button>
                    {consultation.consultation_type === 'telemedicine' && 
                     (consultation.status === 'ongoing' || consultation.status === 'ready_for_doctor') && (
                      <button
                        onClick={() => handleStartVideoCall(consultation)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition flex items-center justify-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        Join Video Call
                      </button>
                    )}
                    {isStaffOrAdmin && consultation.status === 'pending' && (
                      <button
                        onClick={() => handleAssignNurse(consultation.id)}
                        className="px-4 py-2 bg-purple-500 text-white rounded-lg text-sm font-medium hover:bg-purple-600 transition"
                      >
                        Assign Nurse
                      </button>
                    )}
                    {isStaffOrAdmin && consultation.status === 'nurse_review' && (
                      <button
                        onClick={() => handleCompleteTriage(consultation.id)}
                        className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 transition"
                      >
                        Complete Triage
                      </button>
                    )}
                    {isStaffOrAdmin && consultation.status === 'ready_for_doctor' && (
                      <button
                        onClick={() => handleStartConsultation(consultation.id)}
                        className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-medium hover:bg-green-600 transition"
                      >
                        Start Consultation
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

      {/* Add Consultation Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-white">
              Request Consultation
            </h2>
            <form onSubmit={handleAddConsultation} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Consultation Type *
                </label>
                <select
                  name="consultation_type"
                  value={formData.consultation_type}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="in-person">In-Person Consultation</option>
                  <option value="telemedicine">Telemedicine (Video Call)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Chief Complaint *
                </label>
                <textarea
                  name="chief_complaint"
                  value={formData.chief_complaint}
                  onChange={handleInputChange}
                  required
                  rows="3"
                  placeholder="Describe your main health concern..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Preferred Date *
                </label>
                <input
                  type="date"
                  name="scheduled_date"
                  value={formData.scheduled_date}
                  onChange={handleInputChange}
                  required
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Preferred Time *
                </label>
                <input
                  type="time"
                  name="scheduled_time"
                  value={formData.scheduled_time}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Additional Notes
                </label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  rows="2"
                  placeholder="Any additional information..."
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
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Video Call Modal */}
      {showVideoCall && activeConsultation && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-50">
          <VideoCallComponent
            consultationId={activeConsultation.id}
            participantName={activeConsultation.patient_name || 'Participant'}
            onCallEnd={handleVideoCallEnd}
          />
        </div>
      )}
    </div>
  );
};

export default ConsultationsPage;
