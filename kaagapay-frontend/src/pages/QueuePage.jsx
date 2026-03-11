import { useState, useEffect } from 'react';
import { queueService } from '../services';
import { useAuth } from '../context/AuthContext';
import { useWebSocket } from '../context/WebSocketContext';

const QueuePage = () => {
  const { user } = useAuth();
  const { isConnected, subscribe } = useWebSocket();
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentQueue, setCurrentQueue] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [formData, setFormData] = useState({
    appointment_id: null,
    rhu_assigned: user?.rhu_assigned || 'RHU1',
    age: '',
    chief_complaint: '',
    vital_signs: {
      blood_pressure_systolic: '',
      blood_pressure_diastolic: '',
      temperature: '',
      heart_rate: '',
      oxygen_saturation: ''
    },
    medical_history: [],
    is_emergency: false,
    is_pwd: false,
    is_senior: false,
    is_pregnant: false
  });
  
  const isStaffOrAdmin = ['staff', 'admin', 'super_admin'].includes(user?.role);
  const itemsPerPage = 10;

  const getPriorityColor = (score) => {
    if (score >= 90) return 'bg-red-100 text-red-800 border-red-300';
    if (score >= 75) return 'bg-orange-100 text-orange-800 border-orange-300';
    if (score >= 60) return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    if (score >= 40) return 'bg-blue-100 text-blue-800 border-blue-300';
    return 'bg-gray-100 text-gray-800 border-gray-300';
  };

  const getPriorityLabel = (score) => {
    if (score >= 90) return 'URGENT';
    if (score >= 75) return 'HIGH';
    if (score >= 60) return 'MODERATE';
    if (score >= 40) return 'STANDARD';
    return 'ROUTINE';
  };

  const fetchQueues = async () => {
    try {
      setLoading(true);
      const params = {
        rhu: user?.rhu_assigned,
        page: currentPage,
        per_page: itemsPerPage,
        search: searchTerm,
        status: filterStatus !== 'all' ? filterStatus : undefined
      };
      const response = await queueService.getQueues(params);
      setQueues(response.data?.queues?.data || response.data?.queues || []);
      setTotalPages(response.data?.queues?.last_page || 1);
      
      // Get current queue number
      if (response.data?.current_queue) {
        setCurrentQueue(response.data.current_queue);
      }
    } catch (error) {
      console.error('Failed to fetch queues:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddQueue = async (e) => {
    e.preventDefault();
    if (!isStaffOrAdmin) return;
    
    try {
      await queueService.addToQueue(formData);
      setShowModal(false);
      setFormData({
        appointment_id: null,
        rhu_assigned: user?.rhu_assigned || 'RHU1',
        age: '',
        chief_complaint: '',
        vital_signs: {
          blood_pressure_systolic: '',
          blood_pressure_diastolic: '',
          temperature: '',
          heart_rate: '',
          oxygen_saturation: ''
        },
        medical_history: [],
        is_emergency: false,
        is_pwd: false,
        is_senior: false,
        is_pregnant: false
      });
      fetchQueues();
    } catch (error) {
      console.error('Failed to add to queue:', error);
      alert('Failed to add patient to queue');
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (type === 'checkbox') {
      if (name.startsWith('medical_history_')) {
        const condition = name.replace('medical_history_', '');
        setFormData(prev => ({
          ...prev,
          medical_history: checked 
            ? [...prev.medical_history, condition]
            : prev.medical_history.filter(c => c !== condition)
        }));
      } else {
        setFormData(prev => ({ ...prev, [name]: checked }));
      }
    } else if (name.startsWith('vital_signs_')) {
      const vitalSign = name.replace('vital_signs_', '');
      setFormData(prev => ({
        ...prev,
        vital_signs: { ...prev.vital_signs, [vitalSign]: value }
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleNextQueue = async () => {
    if (!isStaffOrAdmin) return;
    
    try {
      await queueService.getNextQueueNumber({ rhu_assigned: user?.rhu_assigned });
      fetchQueues();
    } catch (error) {
      console.error('Failed to call next queue:', error);
    }
  };

  const handleUpdateStatus = async (queueId, status) => {
    try {
      await queueService.updateStatus(queueId, status);
      fetchQueues();
    } catch (error) {
      console.error('Failed to update queue status:', error);
    }
  };

  useEffect(() => {
    fetchQueues();
  }, [currentPage, searchTerm, filterStatus]);

  useEffect(() => {
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchQueues, 30000);
    return () => clearInterval(interval);
  }, []);

  // WebSocket real-time updates
  useEffect(() => {
    if (!isConnected) return;

    // Subscribe to queue updates
    const unsubscribeQueueUpdate = subscribe('queue_update', (data) => {
      console.log('Queue update received:', data);
      fetchQueues(); // Refresh queue list
    });

    const unsubscribeQueueNew = subscribe('queue_new', (data) => {
      console.log('New queue entry:', data);
      fetchQueues(); // Refresh queue list
    });

    const unsubscribeQueueStatus = subscribe('queue_status_change', (data) => {
      console.log('Queue status changed:', data);
      fetchQueues(); // Refresh queue list
    });

    return () => {
      unsubscribeQueueUpdate();
      unsubscribeQueueNew();
      unsubscribeQueueStatus();
    };
  }, [isConnected, subscribe]);

  return (
    <div className="p-4">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
          Queue Management
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {isStaffOrAdmin 
            ? 'Manage patient queue and call next patient' 
            : 'View your queue position and status'
          }
        </p>
      </div>

      {/* Search and Filter Bar */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search by patient name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
          >
            <option value="all">All Status</option>
            <option value="waiting">Waiting</option>
            <option value="serving">Serving</option>
            <option value="completed">Completed</option>
          </select>
          {isStaffOrAdmin && (
            <button
              onClick={() => setShowModal(true)}
              className="px-4 py-2 bg-emerald-500 text-white rounded-lg font-medium hover:bg-emerald-600 transition whitespace-nowrap"
            >
              + Add to Queue
            </button>
          )}
        </div>
      </div>

      {/* Current Queue Display */}
      <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-xl shadow-lg p-6 mb-6 text-white">
        <div className="text-center">
          <p className="text-sm font-medium mb-2">NOW SERVING</p>
          <p className="text-6xl font-bold mb-2">
            {currentQueue?.queue_number || '--'}
          </p>
          {isStaffOrAdmin && (
            <button
              onClick={handleNextQueue}
              className="mt-4 bg-white text-emerald-600 px-6 py-2 rounded-lg font-semibold hover:bg-gray-100 transition"
            >
              Call Next Patient
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-8">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
          <p className="mt-2 text-gray-600 dark:text-gray-400">Loading queue...</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <h2 className="font-semibold text-gray-800 dark:text-white">Queue List</h2>
          </div>
          
          {queues.length === 0 ? (
            <div className="p-8 text-center text-gray-500 dark:text-gray-400">
              <p>No patients in queue</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {queues.map((queue) => (
                <div
                  key={queue.id}
                  className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="text-2xl font-bold text-emerald-600 w-16 text-center flex-shrink-0">
                        {queue.queue_number}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <p className="font-medium text-gray-800 dark:text-white">
                            Patient #{queue.id}
                          </p>
                          {queue.priority_score && (
                            <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${getPriorityColor(queue.priority_score)}`}>
                              {getPriorityLabel(queue.priority_score)} ({queue.priority_score})
                            </span>
                          )}
                          {queue.is_emergency && (
                            <span className="text-xs bg-red-600 text-white px-2 py-0.5 rounded-full font-bold">
                              🚨 EMERGENCY
                            </span>
                          )}
                          {queue.is_senior && (
                            <span className="text-xs bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full">
                              Senior
                            </span>
                          )}
                          {queue.is_pwd && (
                            <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                              PWD
                            </span>
                          )}
                          {queue.is_pregnant && (
                            <span className="text-xs bg-pink-100 text-pink-800 px-2 py-0.5 rounded-full">
                              Pregnant
                            </span>
                          )}
                        </div>
                        <div className="text-sm space-y-1">
                          {queue.age && (
                            <p className="text-gray-600 dark:text-gray-400">
                              Age: <span className="font-medium">{queue.age}</span>
                            </p>
                          )}
                          {queue.chief_complaint && (
                            <p className="text-gray-600 dark:text-gray-400">
                              Chief Complaint: <span className="font-medium">{queue.chief_complaint}</span>
                            </p>
                          )}
                          {queue.vital_signs && Object.values(queue.vital_signs).some(v => v) && (
                            <p className="text-gray-600 dark:text-gray-400 text-xs">
                              Vitals: 
                              {queue.vital_signs.blood_pressure_systolic && queue.vital_signs.blood_pressure_diastolic && 
                                ` BP ${queue.vital_signs.blood_pressure_systolic}/${queue.vital_signs.blood_pressure_diastolic}`}
                              {queue.vital_signs.temperature && ` | Temp ${queue.vital_signs.temperature}°C`}
                              {queue.vital_signs.heart_rate && ` | HR ${queue.vital_signs.heart_rate}bpm`}
                              {queue.vital_signs.oxygen_saturation && ` | O2 ${queue.vital_signs.oxygen_saturation}%`}
                            </p>
                          )}
                          {queue.ai_recommendation && (
                            <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-2 bg-emerald-50 dark:bg-emerald-900/20 p-2 rounded">
                              🤖 AI: {queue.ai_recommendation}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2 flex-shrink-0">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        queue.status === 'serving' ? 'bg-green-100 text-green-800' :
                        queue.status === 'waiting' ? 'bg-yellow-100 text-yellow-800' :
                        queue.status === 'completed' ? 'bg-gray-100 text-gray-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {queue.status || 'waiting'}
                      </span>
                      <div className="flex gap-2">
                        {isStaffOrAdmin && queue.status === 'waiting' && (
                          <button
                            onClick={() => handleUpdateStatus(queue.id, 'serving')}
                            className="text-sm text-emerald-600 hover:underline font-medium"
                          >
                            Serve
                          </button>
                        )}
                        {isStaffOrAdmin && queue.status === 'serving' && (
                          <button
                            onClick={() => handleUpdateStatus(queue.id, 'completed')}
                            className="text-sm text-blue-600 hover:underline font-medium"
                          >
                            Complete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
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

      {/* Add Queue Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-3xl w-full my-8">
            <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-white">
              Add Patient to Queue - Triage Assessment
            </h2>
            <form onSubmit={handleAddQueue} className="space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Age *
                  </label>
                  <input
                    type="number"
                    name="age"
                    value={formData.age}
                    onChange={handleInputChange}
                    required
                    min="0"
                    max="150"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Chief Complaint *
                  </label>
                  <input
                    type="text"
                    name="chief_complaint"
                    value={formData.chief_complaint}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g., Fever, Cough, Headache"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              {/* Vital Signs */}
              <div>
                <h3 className="text-md font-semibold text-gray-800 dark:text-white mb-3">Vital Signs</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Blood Pressure (mmHg)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        name="vital_signs_blood_pressure_systolic"
                        value={formData.vital_signs.blood_pressure_systolic}
                        onChange={handleInputChange}
                        placeholder="Systolic"
                        min="0"
                        max="300"
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                      />
                      <span className="self-center text-gray-500">/</span>
                      <input
                        type="number"
                        name="vital_signs_blood_pressure_diastolic"
                        value={formData.vital_signs.blood_pressure_diastolic}
                        onChange={handleInputChange}
                        placeholder="Diastolic"
                        min="0"
                        max="200"
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Temperature (°C)
                    </label>
                    <input
                      type="number"
                      name="vital_signs_temperature"
                      value={formData.vital_signs.temperature}
                      onChange={handleInputChange}
                      placeholder="e.g., 37.5"
                      step="0.1"
                      min="30"
                      max="45"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Heart Rate (bpm)
                    </label>
                    <input
                      type="number"
                      name="vital_signs_heart_rate"
                      value={formData.vital_signs.heart_rate}
                      onChange={handleInputChange}
                      placeholder="e.g., 72"
                      min="0"
                      max="300"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Oxygen Saturation (%)
                    </label>
                    <input
                      type="number"
                      name="vital_signs_oxygen_saturation"
                      value={formData.vital_signs.oxygen_saturation}
                      onChange={handleInputChange}
                      placeholder="e.g., 98"
                      min="0"
                      max="100"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Medical History */}
              <div>
                <h3 className="text-md font-semibold text-gray-800 dark:text-white mb-3">Medical History</h3>
                <div className="grid grid-cols-2 gap-3">
                  {['Diabetes', 'Hypertension', 'Heart Disease', 'Asthma', 'Cancer', 'Kidney Disease'].map(condition => (
                    <label key={condition} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        name={`medical_history_${condition.toLowerCase().replace(' ', '_')}`}
                        checked={formData.medical_history.includes(condition.toLowerCase().replace(' ', '_'))}
                        onChange={handleInputChange}
                        className="w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">{condition}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Special Populations & Emergency */}
              <div>
                <h3 className="text-md font-semibold text-gray-800 dark:text-white mb-3">Priority Categories</h3>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="is_emergency"
                      checked={formData.is_emergency}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                    />
                    <span className="text-sm font-semibold text-red-600">🚨 Emergency</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="is_pwd"
                      checked={formData.is_pwd}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">PWD (Person with Disability)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="is_senior"
                      checked={formData.is_senior}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">Senior Citizen (60+)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="is_pregnant"
                      checked={formData.is_pregnant}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-pink-600 border-gray-300 rounded focus:ring-pink-500"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">Pregnant</span>
                  </label>
                </div>
              </div>

              <div className="flex gap-3 mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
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
                  Add to Queue & Calculate Priority
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default QueuePage;
