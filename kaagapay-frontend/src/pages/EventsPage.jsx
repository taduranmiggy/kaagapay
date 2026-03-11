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
  clock: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  location: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  users: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
  ticket: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
    </svg>
  ),
  check: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  ),
  x: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  ),
  star: (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  ),
  filter: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
    </svg>
  ),
  refresh: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  ),
};

const eventTypeColors = {
  program: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  event: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  health_campaign: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  vaccination: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  checkup: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
};

const EventsPage = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [registrationForm, setRegistrationForm] = useState(null);
  const [ticketData, setTicketData] = useState(null);
  const [filters, setFilters] = useState({ type: '', upcoming: true });
  const [myRegistrations, setMyRegistrations] = useState([]);

  // Fetch events
  useEffect(() => {
    fetchEvents();
    fetchMyRegistrations();
  }, [filters]);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.type) params.append('type', filters.type);
      if (filters.upcoming) params.append('upcoming', 'true');
      
      const response = await api.get(`/events?${params.toString()}`);
      setEvents(response.data.data.data || []);
    } catch (error) {
      console.error('Failed to fetch events:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyRegistrations = async () => {
    try {
      const response = await api.get('/my-registrations');
      setMyRegistrations(response.data.data.data || []);
    } catch (error) {
      console.error('Failed to fetch registrations:', error);
    }
  };

  const handleRegisterClick = async (event) => {
    try {
      const response = await api.get(`/events/${event.id}/registration-form`);
      if (response.data.data.already_registered) {
        // Show ticket instead
        handleViewTicket(event);
      } else {
        setRegistrationForm(response.data.data);
        setSelectedEvent(event);
        setShowRegistrationModal(true);
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to load registration form');
    }
  };

  const handleViewTicket = async (event) => {
    try {
      const response = await api.get(`/events/${event.id}/my-ticket`);
      setTicketData(response.data.data);
      setSelectedEvent(event);
      setShowTicketModal(true);
    } catch (error) {
      alert(error.response?.data?.message || 'No ticket found');
    }
  };

  const isRegistered = (eventId) => {
    return myRegistrations.some(r => r.event_id === eventId && r.status !== 'cancelled');
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (time) => {
    return new Date(`2000-01-01T${time}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  return (
    <div className="p-4 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-4">
        <h1 className="text-xl lg:text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <span className="text-emerald-600">{Icons.calendar}</span>
          Programs & Events
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Register for health programs and events
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-3 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            {Icons.filter}
            <span>Filter:</span>
          </div>
          <select
            value={filters.type}
            onChange={(e) => setFilters(f => ({ ...f, type: e.target.value }))}
            className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="">All Types</option>
            <option value="program">Programs</option>
            <option value="event">Events</option>
            <option value="health_campaign">Health Campaigns</option>
            <option value="vaccination">Vaccination</option>
            <option value="checkup">Check-ups</option>
          </select>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={filters.upcoming}
              onChange={(e) => setFilters(f => ({ ...f, upcoming: e.target.checked }))}
              className="w-4 h-4 text-emerald-600 rounded"
            />
            <span className="text-gray-700 dark:text-gray-300">Upcoming only</span>
          </label>
          <button
            onClick={fetchEvents}
            className="ml-auto flex items-center gap-1 px-3 py-1.5 text-sm text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded-lg"
          >
            {Icons.refresh}
            Refresh
          </button>
        </div>
      </div>

      {/* Events Grid */}
      {loading ? (
        <div className="text-center py-8 text-gray-500">Loading events...</div>
      ) : events.length === 0 ? (
        <div className="text-center py-8 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <div className="text-gray-400 mb-2">{Icons.calendar}</div>
          <p className="text-gray-600 dark:text-gray-400">No events found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              isRegistered={isRegistered(event.id)}
              onRegister={() => handleRegisterClick(event)}
              onViewTicket={() => handleViewTicket(event)}
              formatDate={formatDate}
              formatTime={formatTime}
            />
          ))}
        </div>
      )}

      {/* My Registrations Section */}
      {myRegistrations.length > 0 && (
        <div className="mt-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
            {Icons.ticket}
            My Registrations
          </h2>
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden">
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {myRegistrations.slice(0, 5).map((reg) => (
                <div key={reg.id} className="p-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {reg.event?.title || 'Event'}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Ticket: {reg.queue_ticket_number} | Status: {reg.status}
                    </p>
                  </div>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                    reg.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                    reg.status === 'attended' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {reg.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Registration Modal */}
      {showRegistrationModal && selectedEvent && registrationForm && (
        <RegistrationModal
          event={selectedEvent}
          formData={registrationForm}
          onClose={() => {
            setShowRegistrationModal(false);
            setSelectedEvent(null);
            setRegistrationForm(null);
          }}
          onSuccess={(data) => {
            setShowRegistrationModal(false);
            setTicketData(data);
            setShowTicketModal(true);
            fetchMyRegistrations();
          }}
        />
      )}

      {/* Ticket Modal */}
      {showTicketModal && ticketData && (
        <TicketModal
          ticketData={ticketData}
          onClose={() => {
            setShowTicketModal(false);
            setTicketData(null);
            setSelectedEvent(null);
          }}
        />
      )}
    </div>
  );
};

// Event Card Component
const EventCard = ({ event, isRegistered, onRegister, onViewTicket, formatDate, formatTime }) => {
  const spotsLeft = event.max_participants ? event.max_participants - event.current_participants : null;
  const isFull = spotsLeft !== null && spotsLeft <= 0;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-start justify-between gap-2">
          <div>
            {event.is_featured && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 mb-1">
                {Icons.star} Featured
              </span>
            )}
            <h3 className="text-sm font-bold text-gray-900 dark:text-white line-clamp-2">
              {event.title}
            </h3>
          </div>
          <span className={`px-2 py-0.5 text-xs font-medium rounded-full whitespace-nowrap ${eventTypeColors[event.type] || 'bg-gray-100 text-gray-800'}`}>
            {event.type.replace('_', ' ')}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-2">
        <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">{event.description}</p>
        
        <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
          {Icons.calendar}
          <span>{formatDate(event.event_date)}</span>
        </div>
        
        <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
          {Icons.clock}
          <span>{formatTime(event.start_time)} - {formatTime(event.end_time)}</span>
        </div>
        
        <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
          {Icons.location}
          <span className="truncate">{event.location}</span>
        </div>

        {spotsLeft !== null && (
          <div className="flex items-center gap-2 text-xs">
            {Icons.users}
            <span className={isFull ? 'text-red-600' : 'text-gray-600 dark:text-gray-400'}>
              {isFull ? 'Full' : `${spotsLeft} spots left`}
            </span>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="p-3 bg-gray-50 dark:bg-gray-700/50">
        {isRegistered ? (
          <button
            onClick={onViewTicket}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-emerald-700 bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-900 dark:text-emerald-300 rounded-lg transition-colors"
          >
            {Icons.ticket}
            View My Ticket
          </button>
        ) : (
          <button
            onClick={onRegister}
            disabled={isFull}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 disabled:cursor-not-allowed rounded-lg transition-colors"
          >
            {isFull ? 'Event Full' : 'Register Now'}
          </button>
        )}
      </div>
    </div>
  );
};

// Registration Modal Component
const RegistrationModal = ({ event, formData, onClose, onSuccess }) => {
  const [form, setForm] = useState({
    full_name: formData.auto_fill_data?.full_name || '',
    date_of_birth: formData.auto_fill_data?.date_of_birth || '',
    phone_number: formData.auto_fill_data?.phone_number || '',
    address: formData.auto_fill_data?.address || '',
    medical_conditions: formData.auto_fill_data?.medical_conditions || '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const response = await api.post(`/events/${event.id}/register`, form);
      onSuccess(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            Register for Event
          </h3>
          <button onClick={onClose} className="p-1 text-gray-500 hover:text-gray-700">
            {Icons.x}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Event Info */}
          <div className="bg-emerald-50 dark:bg-emerald-900/30 rounded-lg p-3">
            <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">{event.title}</p>
            <p className="text-xs text-emerald-600 dark:text-emerald-400">
              {new Date(event.event_date).toLocaleDateString()} | {event.location}
            </p>
          </div>

          {formData.is_first_registration && (
            <div className="bg-blue-50 dark:bg-blue-900/30 rounded-lg p-3">
              <p className="text-xs text-blue-700 dark:text-blue-300">
                Welcome! As a first-time participant, you'll receive priority consideration.
              </p>
            </div>
          )}

          {error && (
            <div className="bg-red-50 dark:bg-red-900/30 rounded-lg p-3">
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm(f => ({ ...f, full_name: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={form.date_of_birth}
                  onChange={(e) => setForm(f => ({ ...f, date_of_birth: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={form.phone_number}
                  onChange={(e) => setForm(f => ({ ...f, phone_number: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                Address
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm(f => ({ ...f, address: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                Medical Conditions (for priority consideration)
              </label>
              <textarea
                value={form.medical_conditions}
                onChange={(e) => setForm(f => ({ ...f, medical_conditions: e.target.value }))}
                placeholder="e.g., Senior citizen, PWD, Diabetes, Hypertension..."
                rows={2}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                Additional Notes
              </label>
              <textarea
                value={form.notes}
                onChange={(e) => setForm(f => ({ ...f, notes: e.target.value }))}
                rows={2}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 rounded-lg"
            >
              {submitting ? 'Registering...' : 'Submit Registration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Ticket Modal Component
const TicketModal = ({ ticketData, onClose }) => {
  const { event, ticket } = ticketData;
  
  const priorityColors = {
    'High Priority': 'bg-red-100 text-red-800 border-red-300',
    'Medium Priority': 'bg-amber-100 text-amber-800 border-amber-300',
    'Standard': 'bg-gray-100 text-gray-800 border-gray-300',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-sm w-full overflow-hidden">
        {/* Ticket Header */}
        <div className="bg-emerald-600 p-4 text-white text-center">
          <div className="text-xs uppercase tracking-wide opacity-80">Queue Ticket</div>
          <div className="text-3xl font-bold mt-1">{ticket.number}</div>
        </div>

        {/* Priority Badge */}
        <div className="flex justify-center -mt-3">
          <span className={`px-4 py-1 text-sm font-bold rounded-full border-2 ${priorityColors[ticket.priority_level] || priorityColors['Standard']}`}>
            {ticket.priority_level}
          </span>
        </div>

        {/* Event Details */}
        <div className="p-4 space-y-3">
          <div className="text-center">
            <p className="text-sm font-bold text-gray-900 dark:text-white">{event.title}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {new Date(event.event_date).toLocaleDateString('en-US', { 
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
              })}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
              <p className="text-xs text-gray-500 dark:text-gray-400">Queue Position</p>
              <p className="text-2xl font-bold text-emerald-600">#{ticket.current_position}</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
              <p className="text-xs text-gray-500 dark:text-gray-400">Priority Score</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{ticket.priority_score}</p>
            </div>
          </div>

          {ticket.priority_factors && ticket.priority_factors.length > 0 && (
            <div className="bg-blue-50 dark:bg-blue-900/30 rounded-lg p-3">
              <p className="text-xs font-medium text-blue-800 dark:text-blue-300 mb-1">Priority Factors:</p>
              <ul className="text-xs text-blue-700 dark:text-blue-400 space-y-0.5">
                {ticket.priority_factors.map((factor, i) => (
                  <li key={i}>• {factor}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="text-center text-xs text-gray-500 dark:text-gray-400">
            <p>Location: {event.location}</p>
            <p>Time: {event.start_time} - {event.end_time}</p>
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
          >
            Close
          </button>
          <p className="text-xs text-center text-gray-500 dark:text-gray-400 mt-2">
            Please show this ticket upon arrival
          </p>
        </div>
      </div>
    </div>
  );
};

export default EventsPage;
