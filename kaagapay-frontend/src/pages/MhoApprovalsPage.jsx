import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { consultationService, prescriptionService } from '../services';
import { Card, Button, Badge, Modal, Skeleton } from '../components/ui';

// Icons
const CheckIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);

const XIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const ClipboardIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
  </svg>
);

const RxIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
  </svg>
);

const MhoApprovalsPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('consultations');
  const [consultations, setConsultations] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState(null);
  const [modalType, setModalType] = useState(null); // 'approve', 'reject'
  const [notes, setNotes] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchPendingApprovals();
  }, []);

  const fetchPendingApprovals = async () => {
    setLoading(true);
    try {
      const [consultRes, prescRes] = await Promise.all([
        consultationService.getPendingMhoApproval(),
        prescriptionService.getPendingValidation(),
      ]);
      setConsultations(consultRes.data?.consultations || []);
      setPrescriptions(prescRes.data?.prescriptions || []);
    } catch (error) {
      console.error('Failed to fetch pending approvals:', error);
    }
    setLoading(false);
  };

  const handleApprove = async () => {
    setProcessing(true);
    try {
      if (activeTab === 'consultations') {
        await consultationService.mhoApprove(selectedItem.id, notes);
        setConsultations(prev => prev.filter(c => c.id !== selectedItem.id));
      } else {
        await prescriptionService.validate(selectedItem.id, notes);
        setPrescriptions(prev => prev.filter(p => p.id !== selectedItem.id));
      }
      closeModal();
    } catch (error) {
      console.error('Approval failed:', error);
    }
    setProcessing(false);
  };

  const handleReject = async () => {
    if (!notes.trim()) {
      alert('Please provide a rejection reason');
      return;
    }
    setProcessing(true);
    try {
      if (activeTab === 'consultations') {
        await consultationService.mhoReject(selectedItem.id, notes);
        setConsultations(prev => prev.filter(c => c.id !== selectedItem.id));
      } else {
        await prescriptionService.reject(selectedItem.id, notes);
        setPrescriptions(prev => prev.filter(p => p.id !== selectedItem.id));
      }
      closeModal();
    } catch (error) {
      console.error('Rejection failed:', error);
    }
    setProcessing(false);
  };

  const openApproveModal = (item) => {
    setSelectedItem(item);
    setModalType('approve');
    setNotes('');
  };

  const openRejectModal = (item) => {
    setSelectedItem(item);
    setModalType('reject');
    setNotes('');
  };

  const closeModal = () => {
    setSelectedItem(null);
    setModalType(null);
    setNotes('');
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getPriorityBadge = (priority) => {
    const colors = {
      urgent: 'bg-red-100 text-red-800',
      high: 'bg-orange-100 text-orange-800',
      normal: 'bg-blue-100 text-blue-800',
      low: 'bg-gray-100 text-gray-800',
    };
    return (
      <Badge className={colors[priority] || colors.normal}>
        {priority?.toUpperCase()}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton variant="card" className="h-20" />
        <div className="grid gap-4">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} variant="card" className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            MHO Approvals
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Review and approve consultations and prescriptions
          </p>
        </div>
        <div className="flex gap-2">
          <Badge variant="info">
            {consultations.length} Consultations
          </Badge>
          <Badge variant="warning">
            {prescriptions.length} Prescriptions
          </Badge>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setActiveTab('consultations')}
          className={`px-4 py-2 flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'consultations'
              ? 'border-emerald-500 text-emerald-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <ClipboardIcon />
          Consultations ({consultations.length})
        </button>
        <button
          onClick={() => setActiveTab('prescriptions')}
          className={`px-4 py-2 flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'prescriptions'
              ? 'border-emerald-500 text-emerald-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <RxIcon />
          Prescriptions ({prescriptions.length})
        </button>
      </div>

      {/* Content */}
      {activeTab === 'consultations' ? (
        <div className="space-y-4">
          {consultations.length === 0 ? (
            <Card className="p-8 text-center text-gray-500">
              No consultations pending approval
            </Card>
          ) : (
            consultations.map((consultation) => (
              <Card key={consultation.id} className="p-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-gray-900 dark:text-white">
                        {consultation.consultation_number}
                      </h3>
                      {getPriorityBadge(consultation.priority)}
                      <Badge variant="secondary">{consultation.consultation_type}</Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 dark:text-gray-400">
                      <div>
                        <span className="font-medium">Patient:</span>{' '}
                        {consultation.patient?.name || 'Unknown'}
                      </div>
                      <div>
                        <span className="font-medium">Doctor:</span>{' '}
                        {consultation.doctor?.name || 'Not assigned'}
                      </div>
                      <div>
                        <span className="font-medium">RHU:</span> {consultation.rhu_assigned}
                      </div>
                      <div>
                        <span className="font-medium">Completed:</span>{' '}
                        {formatDate(consultation.completed_at)}
                      </div>
                    </div>
                    <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-800 rounded">
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Diagnosis:</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {consultation.diagnosis || 'Not recorded'}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2 ml-4">
                    <Button
                      variant="success"
                      size="sm"
                      onClick={() => openApproveModal(consultation)}
                      className="flex items-center gap-1"
                    >
                      <CheckIcon /> Approve
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => openRejectModal(consultation)}
                      className="flex items-center gap-1"
                    >
                      <XIcon /> Reject
                    </Button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {prescriptions.length === 0 ? (
            <Card className="p-8 text-center text-gray-500">
              No prescriptions pending validation
            </Card>
          ) : (
            prescriptions.map((prescription) => (
              <Card key={prescription.id} className="p-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-gray-900 dark:text-white">
                        {prescription.prescription_number}
                      </h3>
                      <Badge variant="secondary">{prescription.rhu_assigned}</Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 dark:text-gray-400">
                      <div>
                        <span className="font-medium">Patient:</span>{' '}
                        {prescription.patient?.name || 'Unknown'}
                      </div>
                      <div>
                        <span className="font-medium">Prescribed By:</span>{' '}
                        {prescription.prescribed_by_doctor?.name || 'Unknown'}
                      </div>
                      <div>
                        <span className="font-medium">Created:</span>{' '}
                        {formatDate(prescription.created_at)}
                      </div>
                      <div>
                        <span className="font-medium">Medications:</span>{' '}
                        {prescription.medications?.length || 0} items
                      </div>
                    </div>
                    <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-800 rounded">
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Diagnosis:</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {prescription.diagnosis || 'Not recorded'}
                      </p>
                      {prescription.medications && prescription.medications.length > 0 && (
                        <div className="mt-2">
                          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Medications:</p>
                          <ul className="list-disc list-inside text-sm text-gray-600 dark:text-gray-400">
                            {prescription.medications.slice(0, 3).map((med, idx) => (
                              <li key={idx}>
                                {med.drug_name} - {med.dosage} ({med.frequency})
                              </li>
                            ))}
                            {prescription.medications.length > 3 && (
                              <li>... and {prescription.medications.length - 3} more</li>
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 ml-4">
                    <Button
                      variant="success"
                      size="sm"
                      onClick={() => openApproveModal(prescription)}
                      className="flex items-center gap-1"
                    >
                      <CheckIcon /> Validate
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => openRejectModal(prescription)}
                      className="flex items-center gap-1"
                    >
                      <XIcon /> Reject
                    </Button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Approval/Rejection Modal */}
      {modalType && selectedItem && (
        <Modal
          isOpen={true}
          onClose={closeModal}
          title={modalType === 'approve' 
            ? `${activeTab === 'consultations' ? 'Approve Consultation' : 'Validate Prescription'}` 
            : `Reject ${activeTab === 'consultations' ? 'Consultation' : 'Prescription'}`
          }
        >
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded">
              <p className="font-medium text-gray-900 dark:text-white">
                {activeTab === 'consultations' 
                  ? selectedItem.consultation_number 
                  : selectedItem.prescription_number
                }
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Patient: {selectedItem.patient?.name}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {modalType === 'approve' ? 'Notes (optional)' : 'Rejection Reason (required)'}
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                  focus:ring-2 focus:ring-emerald-500 focus:border-transparent
                  bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                placeholder={modalType === 'approve' 
                  ? 'Add any notes for the approval...' 
                  : 'Please provide a reason for rejection...'
                }
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={closeModal} disabled={processing}>
                Cancel
              </Button>
              <Button
                variant={modalType === 'approve' ? 'success' : 'danger'}
                onClick={modalType === 'approve' ? handleApprove : handleReject}
                disabled={processing}
              >
                {processing 
                  ? 'Processing...' 
                  : modalType === 'approve' 
                    ? (activeTab === 'consultations' ? 'Approve' : 'Validate')
                    : 'Reject'
                }
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default MhoApprovalsPage;
