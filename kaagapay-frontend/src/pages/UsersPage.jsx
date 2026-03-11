import { useState, useEffect } from 'react';
import { userService } from '../services';
import { useAuth } from '../context/AuthContext';

// SVG Icons
const Icons = {
  users: (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
    </svg>
  ),
  search: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  ),
  check: (
    <svg className="w-4 h-4 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  ),
  x: (
    <svg className="w-4 h-4 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  ),
};

const UsersPage = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ role: '', rhu_assigned: '', is_active: '', search: '' });
  const [selectedUser, setSelectedUser] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 15;

  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'super_admin';
  const isSuperAdmin = currentUser?.role === 'super_admin';

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        per_page: itemsPerPage
      };
      if (filter.role) params.role = filter.role;
      if (filter.rhu_assigned) params.rhu_assigned = filter.rhu_assigned;
      if (filter.is_active !== '') params.is_active = filter.is_active;
      if (filter.search) params.search = filter.search;

      const response = await userService.getAll(params);
      setUsers(response.data?.users?.data || response.data?.users || []);
      setTotalPages(response.data?.users?.last_page || 1);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [filter, currentPage]);

  const handleToggleActive = async (user) => {
    if (!isAdmin) return;
    try {
      await userService.toggleActive(user.id);
      fetchUsers();
    } catch (error) {
      console.error('Failed to toggle user status:', error);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    if (!isAdmin) return;
    try {
      await userService.updateRole(userId, newRole);
      fetchUsers();
      setShowModal(false);
    } catch (error) {
      console.error('Failed to change role:', error);
      alert(error.response?.data?.message || 'Failed to change role');
    }
  };

  const getRoleBadgeColor = (role) => {
    const colors = {
      super_admin: 'bg-purple-100 text-purple-800 border-purple-300',
      admin: 'bg-red-100 text-red-800 border-red-300',
      staff: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      user: 'bg-gray-100 text-gray-800 border-gray-300',
    };
    return colors[role] || colors.user;
  };

  const getAssignableRoles = () => {
    if (isSuperAdmin) return ['admin', 'staff', 'user'];
    if (isAdmin) return ['staff', 'user'];
    return [];
  };

  return (
    <div id="main-content" className="p-4">
      {/* Header */}
      <div className="mb-4">
        <h1 className="text-xl lg:text-2xl font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
          <span className="text-emerald-600">{Icons.users}</span> User Management
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          {isAdmin ? 'Manage all users in the system' : 'View users in your RHU'}
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-4 mb-4">
        <h2 className="text-sm font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
          <span className="text-emerald-600">{Icons.search}</span> Filters
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="search" className="block text-xs font-semibold text-gray-700 dark:text-gray-200 mb-1">
              Search
            </label>
            <input
              id="search"
              type="text"
              placeholder="Name or email..."
              value={filter.search}
              onChange={(e) => setFilter(prev => ({ ...prev, search: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-200 focus:border-emerald-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="roleFilter" className="block text-xs font-semibold text-gray-700 dark:text-gray-200 mb-1">
              Role
            </label>
            <select
              id="roleFilter"
              value={filter.role}
              onChange={(e) => setFilter(prev => ({ ...prev, role: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-200 focus:border-emerald-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="">All Roles</option>
              {isSuperAdmin && <option value="super_admin">Super Admin</option>}
              <option value="admin">Admin</option>
              <option value="staff">Staff</option>
              <option value="user">User</option>
            </select>
          </div>
          <div>
            <label htmlFor="rhuFilter" className="block text-xs font-semibold text-gray-700 dark:text-gray-200 mb-1">
              RHU
            </label>
            <select
              id="rhuFilter"
              value={filter.rhu_assigned}
              onChange={(e) => setFilter(prev => ({ ...prev, rhu_assigned: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-200 focus:border-emerald-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="">All RHU</option>
              <option value="RHU1">RHU1</option>
              <option value="RHU2">RHU2</option>
            </select>
          </div>
          <div>
            <label htmlFor="statusFilter" className="block text-xs font-semibold text-gray-700 dark:text-gray-200 mb-1">
              Status
            </label>
            <select
              id="statusFilter"
              value={filter.is_active}
              onChange={(e) => setFilter(prev => ({ ...prev, is_active: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-200 focus:border-emerald-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="">All Status</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Table */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-8 bg-white dark:bg-gray-800 rounded-xl">
          <div className="w-8 h-8 border-3 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mb-2" />
          <p className="text-sm text-gray-600 dark:text-gray-300">Loading users...</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full" role="table" aria-label="Users list">
              <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
                <tr>
                  <th scope="col" className="px-4 py-2 text-left text-xs font-bold text-gray-900 dark:text-white">Name</th>
                  <th scope="col" className="px-4 py-2 text-left text-xs font-bold text-gray-900 dark:text-white">Email</th>
                  <th scope="col" className="px-4 py-2 text-left text-xs font-bold text-gray-900 dark:text-white">Role</th>
                  <th scope="col" className="px-4 py-2 text-left text-xs font-bold text-gray-900 dark:text-white">RHU</th>
                  <th scope="col" className="px-4 py-2 text-left text-xs font-bold text-gray-900 dark:text-white">Status</th>
                  {isAdmin && <th scope="col" className="px-4 py-2 text-left text-xs font-bold text-gray-900 dark:text-white">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-900 flex items-center justify-center text-sm font-bold text-emerald-600 dark:text-emerald-300">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm font-semibold text-gray-900 dark:text-white">{user.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-300">{user.email}</td>
                    <td className="px-4 py-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${getRoleBadgeColor(user.role)}`}>
                        {user.role.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-300">{user.rhu_assigned || 'N/A'}</td>
                    <td className="px-4 py-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        user.is_active 
                          ? 'bg-green-100 text-green-800 border border-green-300' 
                          : 'bg-red-100 text-red-800 border border-red-300'
                      }`}>
                        {user.is_active ? <>{Icons.check} Active</> : <>{Icons.x} Inactive</>}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-2">
                        <div className="flex gap-1">
                          {user.id !== currentUser?.id && (
                            <>
                              <button
                                onClick={() => handleToggleActive(user)}
                                className={`px-2 py-1 text-xs font-semibold rounded-lg transition-colors ${
                                  user.is_active
                                    ? 'bg-red-100 text-red-700 hover:bg-red-200'
                                    : 'bg-green-100 text-green-700 hover:bg-green-200'
                                }`}
                                aria-label={user.is_active ? `Deactivate ${user.name}` : `Activate ${user.name}`}
                              >
                                {user.is_active ? 'Deactivate' : 'Activate'}
                              </button>
                              <button
                                onClick={() => { setSelectedUser(user); setShowModal(true); }}
                                className="px-2 py-1 text-xs font-semibold bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded-lg transition-colors"
                                aria-label={`Change role for ${user.name}`}
                              >
                                Change Role
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={isAdmin ? 6 : 5} className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                      No users found matching your criteria
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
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

      {/* Change Role Modal */}
      {showModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-sm w-full p-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
              Change Role for {selectedUser.name}
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
              Current role: <span className="font-semibold">{selectedUser.role}</span>
            </p>
            <div className="space-y-2">
              {getAssignableRoles().map((role) => (
                <button
                  key={role}
                  onClick={() => handleRoleChange(selectedUser.id, role)}
                  disabled={selectedUser.role === role}
                  className={`w-full px-3 py-2 text-sm font-semibold rounded-lg transition-colors ${
                    selectedUser.role === role
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                  }`}
                >
                  {role.replace('_', ' ').toUpperCase()}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowModal(false)}
              className="w-full mt-3 px-3 py-2 text-sm font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersPage;
