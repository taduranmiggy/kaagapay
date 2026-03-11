import { useState, useEffect } from 'react';
import { appointmentService } from '../services';
import { useForm } from '../hooks';
import { useAuth } from '../context/AuthContext';

const AppointmentsPage = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const form = useForm(
    {
      appointment_type: '',
      title: '',
      description: '',
      scheduled_date: '',
      scheduled_time: '',
      rhu_assigned: 'RHU1',
    },
    async (values) => {
      try {
        if (editingId) {
          await appointmentService.update(editingId, values);
        } else {
          await appointmentService.create(values);
        }
        form.resetForm();
        setShowModal(false);
        setEditingId(null);
        fetchAppointments();
      } catch (error) {
        console.error('Failed to save appointment:', error);
      }
    }
  );

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const response = await appointmentService.getAll({ per_page: 50 });
      setAppointments(response.appointments.data || []);
    } catch (error) {
      console.error('Failed to fetch appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (appointment) => {
    setEditingId(appointment.id);
    form.setValues(appointment);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (confirm('Are you sure?')) {
      try {
        await appointmentService.delete(id);
        fetchAppointments();
      } catch (error) {
        console.error('Failed to delete appointment:', error);
      }
    }
  };

  const handleCancel = async (id) => {
    try {
      await appointmentService.cancel(id);
      fetchAppointments();
    } catch (error) {
      console.error('Failed to cancel appointment:', error);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold text-gray-800 dark:text-white">Appointments</h1>
        <button
          onClick={() => {
            setEditingId(null);
            form.resetForm();
            setShowModal(true);
          }}
          className="bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-1.5 text-sm rounded-lg"
        >
          New Appointment
        </button>
      </div>

      {loading ? (
        <div className="text-center py-6 text-sm">Loading...</div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700 border-b">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Title</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Date</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Time</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Status</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">RHU</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Actions</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appointment) => (
                <tr key={appointment.id} className="border-b hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-4 py-2 text-sm text-gray-900 dark:text-white">{appointment.title}</td>
                  <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-300">{appointment.scheduled_date}</td>
                  <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-300">{appointment.scheduled_time}</td>
                  <td className="px-4 py-2 text-sm">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                      appointment.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                      appointment.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      appointment.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {appointment.status}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-300">{appointment.rhu_assigned}</td>
                  <td className="px-4 py-2 text-sm space-x-2">
                    {user?.role === 'admin' || user?.role === 'staff' ? (
                      <>
                        <button
                          onClick={() => handleEdit(appointment)}
                          className="text-emerald-500 hover:underline"
                        >
                          Edit
                        </button>
                        {appointment.status !== 'cancelled' && appointment.status !== 'completed' && (
                          <button
                            onClick={() => handleCancel(appointment.id)}
                            className="text-red-500 hover:underline"
                          >
                            Cancel
                          </button>
                        )}
                      </>
                    ) : null}
                    <button
                      onClick={() => handleDelete(appointment.id)}
                      className="text-red-500 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 max-w-sm w-full">
            <h2 className="text-lg font-bold mb-4 dark:text-white">
              {editingId ? 'Edit Appointment' : 'New Appointment'}
            </h2>

            <form onSubmit={form.handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-200 mb-1">Type</label>
                <input
                  type="text"
                  name="appointment_type"
                  value={form.values.appointment_type}
                  onChange={form.handleChange}
                  className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-200 mb-1">Title</label>
                <input
                  type="text"
                  name="title"
                  value={form.values.title}
                  onChange={form.handleChange}
                  className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-200 mb-1">Date</label>
                <input
                  type="date"
                  name="scheduled_date"
                  value={form.values.scheduled_date}
                  onChange={form.handleChange}
                  className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-200 mb-1">Time</label>
                <input
                  type="time"
                  name="scheduled_time"
                  value={form.values.scheduled_time}
                  onChange={form.handleChange}
                  className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-200 mb-1">RHU</label>
                <select
                  name="rhu_assigned"
                  value={form.values.rhu_assigned}
                  onChange={form.handleChange}
                  className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                >
                  <option value="RHU1">RHU1</option>
                  <option value="RHU2">RHU2</option>
                </select>
              </div>

              <div className="flex gap-2 mt-4">
                <button
                  type="submit"
                  className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white py-1.5 text-sm rounded-lg"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 py-1.5 text-sm rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppointmentsPage;
