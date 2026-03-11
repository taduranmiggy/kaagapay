import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { announcementService } from '../services';

const AnnouncementsPage = () => {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, draft, pending, published
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 10;
  
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: 'general',
    rhu_assigned: '',
    image: null
  });
  
  const isStaffOrAdmin = ['staff', 'admin', 'super_admin'].includes(user?.role);
  const isAdmin = ['admin', 'super_admin'].includes(user?.role);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        per_page: itemsPerPage,
        search: searchTerm,
        status: filter !== 'all' ? filter : undefined
      };
      
      const response = await announcementService.getAll(params);
      setAnnouncements(response.data?.announcements?.data || response.data?.announcements || []);
      setTotalPages(response.data?.announcements?.last_page || 1);
    } catch (error) {
      console.error('Failed to fetch announcements:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData(prev => ({ ...prev, image: file }));
    }
  };

  const handleCreateAnnouncement = async (e) => {
    e.preventDefault();
    try {
      const createData = new FormData();
      createData.append('title', formData.title);
      createData.append('content', formData.content);
      createData.append('category', formData.category);
      if (formData.rhu_assigned) createData.append('rhu_assigned', formData.rhu_assigned);
      if (formData.image) createData.append('image', formData.image);
      
      await announcementService.create(createData);
      setShowModal(false);
      setFormData({
        title: '',
        content: '',
        category: 'general',
        rhu_assigned: '',
        image: null
      });
      fetchAnnouncements();
    } catch (error) {
      console.error('Failed to create announcement:', error);
      alert('Failed to create announcement');
    }
  };

  const handleSubmitForApproval = async (id) => {
    try {
      await announcementService.submitForApproval(id);
      fetchAnnouncements();
    } catch (error) {
      console.error('Failed to submit announcement:', error);
    }
  };

  const handleApprove = async (id) => {
    try {
      await announcementService.approve(id);
      fetchAnnouncements();
    } catch (error) {
      console.error('Failed to approve announcement:', error);
    }
  };

  const handleReject = async (id) => {
    const reason = prompt('Enter rejection reason:');
    if (reason) {
      try {
        await announcementService.reject(id, reason);
        fetchAnnouncements();
      } catch (error) {
        console.error('Failed to reject announcement:', error);
      }
    }
  };

  const handlePublish = async (id) => {
    try {
      await announcementService.publish(id);
      fetchAnnouncements();
    } catch (error) {
      console.error('Failed to publish announcement:', error);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, [filter, currentPage, searchTerm]);

  return (
    <div className="p-4">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
          📢 Announcements & Events
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {isStaffOrAdmin 
            ? 'Create and manage program announcements and event updates' 
            : 'View health program announcements and community events'
          }
        </p>
      </div>

      {/* Search and Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 mb-6">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 mb-3">
          <input
            type="text"
            placeholder="Search announcements by title..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
          />
          {isStaffOrAdmin && (
            <button
              onClick={() => setShowModal(true)}
              className="px-4 py-2 bg-emerald-500 text-white rounded-lg font-medium hover:bg-emerald-600 transition whitespace-nowrap"
            >
              + New Announcement
            </button>
          )}
        </div>
        <div className="flex gap-2 flex-wrap">
          {['all', 'draft', 'pending', 'published'].map((status) => (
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
          <p className="mt-2 text-gray-600 dark:text-gray-400">Loading announcements...</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {announcements.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center">
              <div className="text-6xl mb-4">📢</div>
              <p className="text-gray-600 dark:text-gray-400">No announcements found</p>
            </div>
          ) : (
            announcements.map((announcement) => (
              <div
                key={announcement.id}
                className="bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-md transition overflow-hidden"
              >
                {announcement.image_url && (
                  <div className="h-48 bg-gradient-to-r from-emerald-400 to-emerald-600">
                    <img 
                      src={announcement.image_url} 
                      alt={announcement.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-bold text-xl text-gray-800 dark:text-white">
                          {announcement.title}
                        </h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          announcement.status === 'published' ? 'bg-green-100 text-green-800' :
                          announcement.status === 'approved' ? 'bg-blue-100 text-blue-800' :
                          announcement.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {announcement.status || 'draft'}
                        </span>
                      </div>
                      <p className="text-gray-600 dark:text-gray-400 mb-3">
                        {announcement.content || 'No content'}
                      </p>
                      <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                        <span>📅 {new Date(announcement.created_at || Date.now()).toLocaleDateString()}</span>
                        <span>🏥 {announcement.rhu_assigned || 'All RHUs'}</span>
                        {announcement.category && (
                          <span className="px-2 py-1 bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 rounded">
                            {announcement.category}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {isStaffOrAdmin && (
                    <div className="flex gap-2 mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                      {announcement.status === 'draft' && (
                        <>
                          <button
                            onClick={() => alert('Edit announcement (to be implemented)')}
                            className="px-3 py-1.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded text-sm hover:bg-gray-200"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleSubmitForApproval(announcement.id)}
                            className="px-3 py-1.5 bg-emerald-500 text-white rounded text-sm hover:bg-emerald-600"
                          >
                            Submit for Approval
                          </button>
                        </>
                      )}
                      {isAdmin && announcement.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleApprove(announcement.id)}
                            className="px-3 py-1.5 bg-green-500 text-white rounded text-sm hover:bg-green-600"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleReject(announcement.id)}
                            className="px-3 py-1.5 bg-red-500 text-white rounded text-sm hover:bg-red-600"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {isAdmin && announcement.status === 'approved' && (
                        <button
                          onClick={() => handlePublish(announcement.id)}
                          className="px-3 py-1.5 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
                        >
                          Publish
                        </button>
                      )}
                    </div>
                  )}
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

      {/* Create Announcement Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-white">
              Create New Announcement
            </h2>
            <form onSubmit={handleCreateAnnouncement} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  required
                  placeholder="Announcement title..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Content *
                </label>
                <textarea
                  name="content"
                  value={formData.content}
                  onChange={handleInputChange}
                  required
                  rows="5"
                  placeholder="Write your announcement content..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Category *
                  </label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="general">General</option>
                    <option value="health-program">Health Program</option>
                    <option value="event">Event</option>
                    <option value="alert">Alert</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    RHU Assignment
                  </label>
                  <input
                    type="text"
                    name="rhu_assigned"
                    value={formData.rhu_assigned}
                    onChange={handleInputChange}
                    placeholder="Leave blank for all RHUs"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Cover Image
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
                />
                {formData.image && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Selected: {formData.image.name}
                  </p>
                )}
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
                  Create Draft
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnnouncementsPage;
