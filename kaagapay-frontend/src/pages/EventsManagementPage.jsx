import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

// SVG Icons
const Icons = {
  calendar: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  plus: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
    </svg>
  ),
  check: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  ),
  x: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  ),
  clock: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  send: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
    </svg>
  ),
  users: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
  edit: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
    </svg>
  ),
  trash: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  ),
  eye: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    </svg>
  ),
  filter: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
    </svg>
  ),
};

const statusColors = {
  draft: 'bg-gray-100 text-gray-800',
  pending_approval: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  ongoing: 'bg-blue-100 text-blue-800',
  completed: 'bg-purple-100 text-purple-800',
  cancelled: 'bg-gray-300 text-gray-600',
};

const typeOptions = [
  { value: 'program', label: 'Program' },
  { value: 'event', label: 'Event' },
  { value: 'health_campaign', label: 'Health Campaign' },
  { value: 'vaccination', label: 'Vaccination' },
  { value: 'checkup', label: 'Check-up' },
];

const EventsManagementPage = () => {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'super_admin';
  
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [showRegistrationsModal, setShowRegistrationsModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [filters, setFilters] = useState({ status: '', type: '' });
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetchEvents();
    fetchStats();
  }, [filters]);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.type) params.append('type', filters.type);

      const response = await api.get(`/events?${params.toString()}`);
      setEvents(response.data.data.data || []);
    } catch (error) {
      console.error('Failed to fetch events:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/events/statistics/overview');
      setStats(response.data.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const handleSubmitForApproval = async (event) => {
    try {
      await api.post(`/events/${event.id}/submit-for-approval`);
      fetchEvents();
      alert('Event submitted for Super Admin approval');
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to submit');
    }
  };

  const handleApproveEvent = async (eventId) => {
    try {
      await api.post(`/events/${eventId}/approve`);
      setShowApprovalModal(false);
      fetchEvents();
      fetchStats();
      alert('Event approved successfully');
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to approve');
    }
  };

  const handleRejectEvent = async (eventId, reason) => {
    if (!reason.trim()) {
      alert('Please provide a rejection reason');
      return;
    }
    try {
      await api.post(`/events/${eventId}/reject`, { rejection_reason: reason });
      setShowApprovalModal(false);
      fetchEvents();
      fetchStats();
      alert('Event rejected');
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to reject');
    }
  };

  const handleCancelEvent = async (event) => {
    if (!confirm('Are you sure you want to cancel this event?')) return;
    try {
      await api.post(`/events/${event.id}/cancel`);
      fetchEvents();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to cancel');
    }
  };

  const handleDeleteEvent = async (event) => {
    if (!confirm('Are you sure you want to delete this event permanently?')) return;
    try {
      await api.delete(`/events/${event.id}`);
      fetchEvents();
      fetchStats();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to delete');
    }
  };

  return (
    <div className="p-4 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <span className="text-emerald-600">{Icons.calendar}</span>
            Events Management
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {isSuperAdmin ? 'Approve and manage all events' : 'Create and manage health events'}
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
        >
          {Icons.plus}
          Create Event
        </button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <StatCard label="Total Events" value={stats.total} color="gray" />
          <StatCard label="Pending Approval" value={stats.pending_approval} color="yellow" highlight={isSuperAdmin} />
          <StatCard label="Approved" value={stats.approved} color="green" />
          <StatCard label="Upcoming" value={stats.upcoming} color="blue" />
        </div>
      )}

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-3 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
            {Icons.filter} Filters:
          </span>
          <select
            value={filters.status}
            onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}
            className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="">All Status</option>
            <option value="draft">Draft</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select
            value={filters.type}
            onChange={(e) => setFilters(f => ({ ...f, type: e.target.value }))}
            className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="">All Types</option>
            {typeOptions.map(t => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Pending Approvals Section (Super Admin) */}
      {isSuperAdmin && events.filter(e => e.status === 'pending_approval').length > 0 && (
        <div className="mb-4">
          <h2 className="text-sm font-bold text-yellow-700 dark:text-yellow-400 mb-2 flex items-center gap-2">
            {Icons.clock} Pending Your Approval
          </h2>
          <div className="space-y-2">
            {events.filter(e => e.status === 'pending_approval').map(event => (
              <PendingApprovalCard
                key={event.id}
                event={event}
                onApprove={() => {
                  setSelectedEvent(event);
                  setShowApprovalModal(true);
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Events Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300">Event</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300">Type</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300">Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300">Registrations</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 dark:text-gray-300">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-500">Loading...</td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-500">No events found</td>
                </tr>
              ) : (
                events.map(event => (
                  <tr key={event.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white truncate max-w-[200px]">{event.title}</p>
                        <p className="text-xs text-gray-500">{event.location}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="capitalize text-gray-700 dark:text-gray-300">{event.type.replace('_', ' ')}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                      {new Date(event.event_date).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${statusColors[event.status]}`}>
                        {event.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => {
                          setSelectedEvent(event);
                          setShowRegistrationsModal(true);
                        }}
                        className="flex items-center gap-1 text-emerald-600 hover:text-emerald-700"
                      >
                        {Icons.users}
                        <span>{event.registrations_count || 0}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {event.status === 'draft' && (
                          <button
                            onClick={() => handleSubmitForApproval(event)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                            title="Submit for Approval"
                          >
                            {Icons.send}
                          </button>
                        )}
                        {isSuperAdmin && event.status === 'pending_approval' && (
                          <button
                            onClick={() => {
                              setSelectedEvent(event);
                              setShowApprovalModal(true);
                            }}
                            className="p-1.5 text-green-600 hover:bg-green-50 rounded"
                            title="Review & Approve"
                          >
                            {Icons.check}
                          </button>
                        )}
                        {['draft', 'rejected'].includes(event.status) && (
                          <button
                            onClick={() => {
                              setSelectedEvent(event);
                              setShowCreateModal(true);
                            }}
                            className="p-1.5 text-gray-600 hover:bg-gray-100 rounded"
                            title="Edit"
                          >
                            {Icons.edit}
                          </button>
                        )}
                        {event.status === 'approved' && (
                          <button
                            onClick={() => handleCancelEvent(event)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                            title="Cancel"
                          >
                            {Icons.x}
                          </button>
                        )}
                        {(isSuperAdmin || event.status === 'draft') && (
                          <button
                            onClick={() => handleDeleteEvent(event)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                            title="Delete"
                          >
                            {Icons.trash}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showCreateModal && (
        <CreateEventModal
          event={selectedEvent}
          onClose={() => {
            setShowCreateModal(false);
            setSelectedEvent(null);
          }}
          onSuccess={() => {
            setShowCreateModal(false);
            setSelectedEvent(null);
            fetchEvents();
            fetchStats();
          }}
        />
      )}

      {/* Approval Modal (Super Admin) */}
      {showApprovalModal && selectedEvent && (
        <ApprovalModal
          event={selectedEvent}
          onClose={() => {
            setShowApprovalModal(false);
            setSelectedEvent(null);
          }}
          onApprove={() => handleApproveEvent(selectedEvent.id)}
          onReject={(reason) => handleRejectEvent(selectedEvent.id, reason)}
        />
      )}

      {/* Registrations Modal */}
      {showRegistrationsModal && selectedEvent && (
        <RegistrationsModal
          event={selectedEvent}
          onClose={() => {
            setShowRegistrationsModal(false);
            setSelectedEvent(null);
          }}
        />
      )}
    </div>
  );
};

// Stat Card Component
const StatCard = ({ label, value, color, highlight }) => {
  const colors = {
    gray: 'bg-gray-100 dark:bg-gray-700',
    yellow: highlight ? 'bg-yellow-100 dark:bg-yellow-900 ring-2 ring-yellow-400' : 'bg-yellow-50 dark:bg-yellow-900/50',
    green: 'bg-green-50 dark:bg-green-900/50',
    blue: 'bg-blue-50 dark:bg-blue-900/50',
  };

  return (
    <div className={`${colors[color]} rounded-xl p-3`}>
      <p className="text-xs text-gray-600 dark:text-gray-400">{label}</p>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
    </div>
  );
};

// Pending Approval Card
const PendingApprovalCard = ({ event, onApprove }) => (
  <div className="bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-700 rounded-lg p-3 flex items-center justify-between">
    <div>
      <p className="font-medium text-gray-900 dark:text-white">{event.title}</p>
      <p className="text-xs text-gray-600 dark:text-gray-400">
        By {event.creator?.name} | {new Date(event.event_date).toLocaleDateString()}
      </p>
    </div>
    <button
      onClick={onApprove}
      className="px-3 py-1.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
    >
      Review
    </button>
  </div>
);

// Create Event Modal
const CreateEventModal = ({ event, onClose, onSuccess }) => {
  const [form, setForm] = useState({
    title: event?.title || '',
    description: event?.description || '',
    type: event?.type || 'event',
    event_date: event?.event_date ? event.event_date.split('T')[0] : '',
    start_time: event?.start_time || '',
    end_time: event?.end_time || '',
    location: event?.location || '',
    rhu_assigned: event?.rhu_assigned || 'RHU1',
    max_participants: event?.max_participants || '',
    requires_registration: event?.requires_registration ?? true,
    is_featured: event?.is_featured || false,
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (event?.id) {
        await api.put(`/events/${event.id}`, form);
      } else {
        await api.post('/events', form);
      }
      onSuccess();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to save event');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            {event ? 'Edit Event' : 'Create New Event'}
          </h3>
          <button onClick={onClose} className="p-1 text-gray-500 hover:text-gray-700">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Description *</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Type *</label>
              <select
                value={form.type}
                onChange={(e) => setForm(f => ({ ...f, type: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
              >
                {typeOptions.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">RHU *</label>
              <select
                value={form.rhu_assigned}
                onChange={(e) => setForm(f => ({ ...f, rhu_assigned: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
              >
                <option value="RHU1">RHU 1</option>
                <option value="RHU2">RHU 2</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Date *</label>
              <input
                type="date"
                required
                value={form.event_date}
                onChange={(e) => setForm(f => ({ ...f, event_date: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Start *</label>
              <input
                type="time"
                required
                value={form.start_time}
                onChange={(e) => setForm(f => ({ ...f, start_time: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">End *</label>
              <input
                type="time"
                required
                value={form.end_time}
                onChange={(e) => setForm(f => ({ ...f, end_time: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Location *</label>
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => setForm(f => ({ ...f, location: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Max Participants</label>
            <input
              type="number"
              min="1"
              value={form.max_participants}
              onChange={(e) => setForm(f => ({ ...f, max_participants: e.target.value }))}
              placeholder="Leave empty for unlimited"
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
            />
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.requires_registration}
                onChange={(e) => setForm(f => ({ ...f, requires_registration: e.target.checked }))}
                className="w-4 h-4 text-emerald-600 rounded"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Requires Registration</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setForm(f => ({ ...f, is_featured: e.target.checked }))}
                className="w-4 h-4 text-emerald-600 rounded"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Featured Event</span>
            </label>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 rounded-lg"
            >
              {submitting ? 'Saving...' : 'Save as Draft'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Approval Modal (Super Admin)
const ApprovalModal = ({ event, onClose, onApprove, onReject }) => {
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">Review Event</h3>
        </div>

        <div className="p-4 space-y-3">
          <div>
            <p className="text-sm font-bold text-gray-900 dark:text-white">{event.title}</p>
            <p className="text-xs text-gray-500">Created by: {event.creator?.name}</p>
          </div>
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3 text-sm">
            <p className="text-gray-700 dark:text-gray-300">{event.description}</p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div><span className="text-gray-500">Type:</span> <span className="capitalize">{event.type?.replace('_', ' ')}</span></div>
            <div><span className="text-gray-500">Date:</span> {new Date(event.event_date).toLocaleDateString()}</div>
            <div><span className="text-gray-500">Time:</span> {event.start_time} - {event.end_time}</div>
            <div><span className="text-gray-500">Location:</span> {event.location}</div>
          </div>

          {showRejectForm ? (
            <div className="space-y-2">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">Rejection Reason</label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Please provide a reason for rejection..."
                rows={3}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 resize-none"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => setShowRejectForm(false)}
                  className="flex-1 px-3 py-2 text-sm font-semibold text-gray-700 bg-gray-100 rounded-lg"
                >
                  Back
                </button>
                <button
                  onClick={() => onReject(rejectionReason)}
                  className="flex-1 px-3 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg"
                >
                  Confirm Reject
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={onClose}
                className="flex-1 px-4 py-2 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={() => setShowRejectForm(true)}
                className="flex-1 px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg"
              >
                Reject
              </button>
              <button
                onClick={onApprove}
                className="flex-1 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
              >
                Approve
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Registrations Modal
const RegistrationsModal = ({ event, onClose }) => {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetchRegistrations();
    fetchStats();
  }, []);

  const fetchRegistrations = async () => {
    try {
      const response = await api.get(`/events/${event.id}/registrations?by_priority=true`);
      setRegistrations(response.data.data.data || []);
    } catch (error) {
      console.error('Failed to fetch registrations:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get(`/events/${event.id}/queue-statistics`);
      setStats(response.data.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const handleMarkAttendance = async (registrationId, status) => {
    try {
      await api.patch(`/events/registrations/${registrationId}/attendance`, { status });
      fetchRegistrations();
      fetchStats();
    } catch (error) {
      alert('Failed to update attendance');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Registrations</h3>
            <p className="text-xs text-gray-500">{event.title}</p>
          </div>
          <button onClick={onClose} className="p-1 text-gray-500 hover:text-gray-700">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Stats */}
        {stats && (
          <div className="p-4 bg-gray-50 dark:bg-gray-700/50 grid grid-cols-4 gap-2 text-center text-xs">
            <div>
              <p className="text-gray-500">Total</p>
              <p className="font-bold text-gray-900 dark:text-white">{stats.total_registered}</p>
            </div>
            <div>
              <p className="text-gray-500">Confirmed</p>
              <p className="font-bold text-green-600">{stats.confirmed}</p>
            </div>
            <div>
              <p className="text-gray-500">Attended</p>
              <p className="font-bold text-blue-600">{stats.attended}</p>
            </div>
            <div>
              <p className="text-gray-500">No Show</p>
              <p className="font-bold text-red-600">{stats.no_show}</p>
            </div>
          </div>
        )}

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-8 text-center text-gray-500">Loading...</div>
          ) : registrations.length === 0 ? (
            <div className="p-8 text-center text-gray-500">No registrations yet</div>
          ) : (
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {registrations.map((reg, index) => (
                <div key={reg.id} className="p-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-emerald-100 dark:bg-emerald-900 rounded-full flex items-center justify-center text-sm font-bold text-emerald-700">
                      {index + 1}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{reg.full_name}</p>
                      <p className="text-xs text-gray-500">
                        Ticket: {reg.queue_ticket_number} | Score: {reg.priority_score}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 text-xs rounded-full ${
                      reg.status === 'attended' ? 'bg-green-100 text-green-800' :
                      reg.status === 'no_show' ? 'bg-red-100 text-red-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {reg.status}
                    </span>
                    {reg.status === 'confirmed' && (
                      <>
                        <button
                          onClick={() => handleMarkAttendance(reg.id, 'attended')}
                          className="p-1 text-green-600 hover:bg-green-50 rounded"
                          title="Mark as Attended"
                        >
                          {Icons.check}
                        </button>
                        <button
                          onClick={() => handleMarkAttendance(reg.id, 'no_show')}
                          className="p-1 text-red-600 hover:bg-red-50 rounded"
                          title="Mark as No Show"
                        >
                          {Icons.x}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventsManagementPage;
