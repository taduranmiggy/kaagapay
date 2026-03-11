import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { medicineService } from '../services';

const MedicinePage = () => {
  const { user } = useAuth();
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statistics, setStatistics] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showStockModal, setShowStockModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    category: '',
    status: '',
    rhu: user?.rhu_assigned || '',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [editMode, setEditMode] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    generic_name: '',
    brand_name: '',
    category: 'antibiotics',
    dosage_form: 'tablet',
    strength: '',
    description: '',
    quantity: 0,
    minimum_stock: 10,
    unit: 'pieces',
    unit_price: 0,
    expiry_date: '',
    batch_number: '',
    supplier: '',
    storage_location: '',
    requires_prescription: false,
    is_controlled: false,
    rhu_assigned: user?.rhu_assigned || 'RHU1',
  });

  const [stockAdjustment, setStockAdjustment] = useState({
    type: 'add',
    quantity: '',
    reason: '',
    batch_number: '',
    expiry_date: '',
    supplier: '',
  });

  const isStaffOrAdmin = ['staff', 'admin', 'super_admin'].includes(user?.role);
  const isAdmin = ['admin', 'super_admin'].includes(user?.role);

  const categories = {
    antibiotics: 'Antibiotics',
    analgesics: 'Analgesics/Pain Relievers',
    antipyretics: 'Antipyretics/Fever Reducers',
    antihypertensives: 'Antihypertensives',
    antidiabetics: 'Antidiabetics',
    vitamins: 'Vitamins',
    supplements: 'Supplements',
    antihistamines: 'Antihistamines',
    antacids: 'Antacids',
    vaccines: 'Vaccines',
    contraceptives: 'Contraceptives',
    respiratory: 'Respiratory',
    dermatological: 'Dermatological',
    ophthalmic: 'Ophthalmic',
    other: 'Other',
  };

  const dosageForms = {
    tablet: 'Tablet',
    capsule: 'Capsule',
    syrup: 'Syrup',
    suspension: 'Suspension',
    injection: 'Injectable',
    cream: 'Cream',
    ointment: 'Ointment',
    drops: 'Drops',
    inhaler: 'Inhaler',
    suppository: 'Suppository',
    patch: 'Patch',
    powder: 'Powder',
  };

  const fetchMedicines = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        per_page: 15,
        search: searchTerm || undefined,
        category: filters.category || undefined,
        status: filters.status || undefined,
        rhu: filters.rhu || undefined,
      };

      const response = await medicineService.getAll(params);
      setMedicines(response.data?.data?.data || []);
      setTotalPages(response.data?.data?.last_page || 1);
    } catch (error) {
      console.error('Failed to fetch medicines:', error);
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm, filters]);

  const fetchStatistics = useCallback(async () => {
    try {
      const response = await medicineService.getStatistics(filters.rhu);
      setStatistics(response.data?.data || null);
    } catch (error) {
      console.error('Failed to fetch statistics:', error);
    }
  }, [filters.rhu]);

  useEffect(() => {
    if (isStaffOrAdmin) {
      fetchMedicines();
      fetchStatistics();
    }
  }, [fetchMedicines, fetchStatistics, isStaffOrAdmin]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
    setCurrentPage(1);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      generic_name: '',
      brand_name: '',
      category: 'antibiotics',
      dosage_form: 'tablet',
      strength: '',
      description: '',
      quantity: 0,
      minimum_stock: 10,
      unit: 'pieces',
      unit_price: 0,
      expiry_date: '',
      batch_number: '',
      supplier: '',
      storage_location: '',
      requires_prescription: false,
      is_controlled: false,
      rhu_assigned: user?.rhu_assigned || 'RHU1',
    });
    setEditMode(false);
    setSelectedMedicine(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editMode && selectedMedicine) {
        await medicineService.update(selectedMedicine.id, formData);
      } else {
        await medicineService.create(formData);
      }
      setShowModal(false);
      resetForm();
      fetchMedicines();
      fetchStatistics();
    } catch (error) {
      console.error('Failed to save medicine:', error);
      alert(error.response?.data?.message || 'Failed to save medicine');
    }
  };

  const handleEdit = (medicine) => {
    setFormData({
      name: medicine.name || '',
      generic_name: medicine.generic_name || '',
      brand_name: medicine.brand_name || '',
      category: medicine.category || 'antibiotics',
      dosage_form: medicine.dosage_form || 'tablet',
      strength: medicine.strength || '',
      description: medicine.description || '',
      quantity: medicine.quantity || 0,
      minimum_stock: medicine.minimum_stock || 10,
      unit: medicine.unit || 'pieces',
      unit_price: medicine.unit_price || 0,
      expiry_date: medicine.expiry_date ? medicine.expiry_date.split('T')[0] : '',
      batch_number: medicine.batch_number || '',
      supplier: medicine.supplier || '',
      storage_location: medicine.storage_location || '',
      requires_prescription: medicine.requires_prescription || false,
      is_controlled: medicine.is_controlled || false,
      rhu_assigned: medicine.rhu_assigned || 'RHU1',
    });
    setSelectedMedicine(medicine);
    setEditMode(true);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this medicine?')) return;
    try {
      await medicineService.delete(id);
      fetchMedicines();
      fetchStatistics();
    } catch (error) {
      console.error('Failed to delete medicine:', error);
      alert('Failed to delete medicine');
    }
  };

  const openStockModal = (medicine, type) => {
    setSelectedMedicine(medicine);
    setStockAdjustment({
      type,
      quantity: '',
      reason: '',
      batch_number: '',
      expiry_date: '',
      supplier: '',
    });
    setShowStockModal(true);
  };

  const handleStockAdjust = async (e) => {
    e.preventDefault();
    try {
      if (stockAdjustment.type === 'add') {
        await medicineService.addStock(selectedMedicine.id, {
          quantity: parseInt(stockAdjustment.quantity),
          reason: stockAdjustment.reason,
          batch_number: stockAdjustment.batch_number || undefined,
          expiry_date: stockAdjustment.expiry_date || undefined,
          supplier: stockAdjustment.supplier || undefined,
        });
      } else {
        await medicineService.removeStock(selectedMedicine.id, {
          quantity: parseInt(stockAdjustment.quantity),
          reason: stockAdjustment.reason,
          type: 'stock_out',
        });
      }
      setShowStockModal(false);
      setSelectedMedicine(null);
      fetchMedicines();
      fetchStatistics();
    } catch (error) {
      console.error('Failed to adjust stock:', error);
      alert(error.response?.data?.message || 'Failed to adjust stock');
    }
  };

  const openDetailsModal = (medicine) => {
    setSelectedMedicine(medicine);
    setShowDetailsModal(true);
  };

  const getStatusBadge = (status) => {
    const styles = {
      available: 'bg-green-100 text-green-800 border-green-300',
      low_stock: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      out_of_stock: 'bg-red-100 text-red-800 border-red-300',
      expired: 'bg-gray-100 text-gray-800 border-gray-300',
      discontinued: 'bg-purple-100 text-purple-800 border-purple-300',
    };
    const labels = {
      available: 'Available',
      low_stock: 'Low Stock',
      out_of_stock: 'Out of Stock',
      expired: 'Expired',
      discontinued: 'Discontinued',
    };
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full border ${styles[status] || styles.available}`}>
        {labels[status] || status}
      </span>
    );
  };

  const isExpiringSoon = (expiryDate) => {
    if (!expiryDate) return false;
    const expiry = new Date(expiryDate);
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    return expiry <= thirtyDaysFromNow && expiry > new Date();
  };

  if (!isStaffOrAdmin) {
    return (
      <div className="p-4">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-800">You do not have permission to access this page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
          💊 Medicine Inventory
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Manage medicine stock, track expiry dates, and monitor inventory levels
        </p>
      </div>

      {/* Statistics Cards */}
      {statistics && (
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl">💊</span>
              <span className="text-2xl font-bold text-gray-800 dark:text-white">
                {statistics.overview?.total_medicines || 0}
              </span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">Total Medicines</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl">💰</span>
              <span className="text-lg font-bold text-gray-800 dark:text-white">
                ₱{(statistics.overview?.total_value || 0).toLocaleString()}
              </span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">Total Value</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl">⚠️</span>
              <span className="text-2xl font-bold text-yellow-600">
                {statistics.overview?.low_stock || 0}
              </span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">Low Stock</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl">🚨</span>
              <span className="text-2xl font-bold text-red-600">
                {statistics.overview?.out_of_stock || 0}
              </span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">Out of Stock</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl">⏰</span>
              <span className="text-2xl font-bold text-orange-600">
                {statistics.overview?.expiring_soon || 0}
              </span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">Expiring Soon</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl">❌</span>
              <span className="text-2xl font-bold text-gray-600">
                {statistics.overview?.expired || 0}
              </span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">Expired</p>
          </div>
        </div>
      )}

      {/* Alerts */}
      {statistics?.low_stock_alerts?.length > 0 && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 mb-6">
          <h3 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-2">⚠️ Low Stock Alerts</h3>
          <div className="flex flex-wrap gap-2">
            {statistics.low_stock_alerts.slice(0, 5).map(med => (
              <span key={med.id} className="px-2 py-1 bg-yellow-100 dark:bg-yellow-800 text-yellow-800 dark:text-yellow-100 rounded text-sm">
                {med.name} ({med.quantity} {med.unit})
              </span>
            ))}
            {statistics.low_stock_alerts.length > 5 && (
              <span className="px-2 py-1 text-yellow-600 text-sm">+{statistics.low_stock_alerts.length - 5} more</span>
            )}
          </div>
        </div>
      )}

      {statistics?.expiring_soon_alerts?.length > 0 && (
        <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-4 mb-6">
          <h3 className="font-semibold text-orange-800 dark:text-orange-200 mb-2">⏰ Expiring Soon</h3>
          <div className="flex flex-wrap gap-2">
            {statistics.expiring_soon_alerts.slice(0, 5).map(med => (
              <span key={med.id} className="px-2 py-1 bg-orange-100 dark:bg-orange-800 text-orange-800 dark:text-orange-100 rounded text-sm">
                {med.name} (Exp: {new Date(med.expiry_date).toLocaleDateString()})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Search and Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-3 mb-4">
          <input
            type="text"
            placeholder="Search medicines..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white"
          />
          <select
            name="category"
            value={filters.category}
            onChange={handleFilterChange}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
          >
            <option value="">All Categories</option>
            {Object.entries(categories).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <select
            name="status"
            value={filters.status}
            onChange={handleFilterChange}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
          >
            <option value="">All Status</option>
            <option value="available">Available</option>
            <option value="low_stock">Low Stock</option>
            <option value="out_of_stock">Out of Stock</option>
            <option value="expired">Expired</option>
          </select>
          {user?.role === 'super_admin' && (
            <select
              name="rhu"
              value={filters.rhu}
              onChange={handleFilterChange}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
            >
              <option value="">All RHUs</option>
              <option value="RHU1">RHU 1</option>
              <option value="RHU2">RHU 2</option>
            </select>
          )}
          <button
            onClick={() => { resetForm(); setShowModal(true); }}
            className="px-4 py-2 bg-emerald-500 text-white rounded-lg font-medium hover:bg-emerald-600 transition whitespace-nowrap"
          >
            + Add Medicine
          </button>
        </div>
      </div>

      {/* Medicine Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500 mx-auto"></div>
            <p className="mt-2 text-gray-600 dark:text-gray-400">Loading medicines...</p>
          </div>
        ) : medicines.length === 0 ? (
          <div className="p-8 text-center">
            <span className="text-4xl">💊</span>
            <p className="mt-2 text-gray-600 dark:text-gray-400">No medicines found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Medicine</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Category</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Stock</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Expiry</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Status</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {medicines.map((medicine) => (
                    <tr key={medicine.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-gray-800 dark:text-white">{medicine.name}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {medicine.generic_name} {medicine.strength && `• ${medicine.strength}`}
                          </p>
                          <p className="text-xs text-gray-400">{dosageForms[medicine.dosage_form]}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-gray-600 dark:text-gray-300">
                          {categories[medicine.category] || medicine.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`font-semibold ${medicine.quantity <= medicine.minimum_stock ? 'text-red-600' : 'text-gray-800 dark:text-white'}`}>
                          {medicine.quantity}
                        </span>
                        <span className="text-xs text-gray-500 ml-1">{medicine.unit}</span>
                        <p className="text-xs text-gray-400">Min: {medicine.minimum_stock}</p>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {medicine.expiry_date ? (
                          <span className={`text-sm ${isExpiringSoon(medicine.expiry_date) ? 'text-orange-600 font-medium' : 'text-gray-600 dark:text-gray-300'}`}>
                            {new Date(medicine.expiry_date).toLocaleDateString()}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {getStatusBadge(medicine.status)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => openDetailsModal(medicine)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                            title="View Details"
                          >
                            👁️
                          </button>
                          <button
                            onClick={() => openStockModal(medicine, 'add')}
                            className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded"
                            title="Add Stock"
                          >
                            ➕
                          </button>
                          <button
                            onClick={() => openStockModal(medicine, 'remove')}
                            className="p-1.5 text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-900/20 rounded"
                            title="Remove Stock"
                          >
                            ➖
                          </button>
                          <button
                            onClick={() => handleEdit(medicine)}
                            className="p-1.5 text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 rounded"
                            title="Edit"
                          >
                            ✏️
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => handleDelete(medicine.id)}
                              className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                              title="Delete"
                            >
                              🗑️
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1 border rounded disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 border rounded disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add/Edit Medicine Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center sticky top-0 bg-white dark:bg-gray-800">
              <h2 className="text-lg font-semibold text-gray-800 dark:text-white">
                {editMode ? 'Edit Medicine' : 'Add New Medicine'}
              </h2>
              <button onClick={() => { setShowModal(false); resetForm(); }} className="text-gray-500 hover:text-gray-700">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Medicine Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Generic Name
                  </label>
                  <input
                    type="text"
                    name="generic_name"
                    value={formData.generic_name}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Brand Name
                  </label>
                  <input
                    type="text"
                    name="brand_name"
                    value={formData.brand_name}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Category *
                  </label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    {Object.entries(categories).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Dosage Form *
                  </label>
                  <select
                    name="dosage_form"
                    value={formData.dosage_form}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    {Object.entries(dosageForms).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Strength
                  </label>
                  <input
                    type="text"
                    name="strength"
                    value={formData.strength}
                    onChange={handleInputChange}
                    placeholder="e.g., 500mg"
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Initial Quantity *
                  </label>
                  <input
                    type="number"
                    name="quantity"
                    value={formData.quantity}
                    onChange={handleInputChange}
                    min="0"
                    required
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Minimum Stock *
                  </label>
                  <input
                    type="number"
                    name="minimum_stock"
                    value={formData.minimum_stock}
                    onChange={handleInputChange}
                    min="1"
                    required
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Unit *
                  </label>
                  <select
                    name="unit"
                    value={formData.unit}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="pieces">Pieces</option>
                    <option value="tablets">Tablets</option>
                    <option value="capsules">Capsules</option>
                    <option value="bottles">Bottles</option>
                    <option value="boxes">Boxes</option>
                    <option value="vials">Vials</option>
                    <option value="ampules">Ampules</option>
                    <option value="tubes">Tubes</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Unit Price (₱)
                  </label>
                  <input
                    type="number"
                    name="unit_price"
                    value={formData.unit_price}
                    onChange={handleInputChange}
                    min="0"
                    step="0.01"
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Expiry Date
                  </label>
                  <input
                    type="date"
                    name="expiry_date"
                    value={formData.expiry_date}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Batch Number
                  </label>
                  <input
                    type="text"
                    name="batch_number"
                    value={formData.batch_number}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Supplier
                  </label>
                  <input
                    type="text"
                    name="supplier"
                    value={formData.supplier}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Storage Location
                  </label>
                  <input
                    type="text"
                    name="storage_location"
                    value={formData.storage_location}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Assigned RHU
                  </label>
                  <select
                    name="rhu_assigned"
                    value={formData.rhu_assigned}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="RHU1">RHU 1</option>
                    <option value="RHU2">RHU 2</option>
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="requires_prescription"
                    checked={formData.requires_prescription}
                    onChange={handleInputChange}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Requires Prescription</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="is_controlled"
                    checked={formData.is_controlled}
                    onChange={handleInputChange}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Controlled Substance</span>
                </label>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={2}
                  className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); resetForm(); }}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600"
                >
                  {editMode ? 'Update' : 'Add'} Medicine
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {showStockModal && selectedMedicine && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md">
            <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-800 dark:text-white">
                {stockAdjustment.type === 'add' ? '➕ Add Stock' : '➖ Remove Stock'}
              </h2>
              <button onClick={() => setShowStockModal(false)} className="text-gray-500 hover:text-gray-700">✕</button>
            </div>
            <form onSubmit={handleStockAdjust} className="p-4 space-y-4">
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                <p className="font-medium text-gray-800 dark:text-white">{selectedMedicine.name}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Current Stock: {selectedMedicine.quantity} {selectedMedicine.unit}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Quantity *
                </label>
                <input
                  type="number"
                  value={stockAdjustment.quantity}
                  onChange={(e) => setStockAdjustment(prev => ({ ...prev, quantity: e.target.value }))}
                  min="1"
                  max={stockAdjustment.type === 'remove' ? selectedMedicine.quantity : undefined}
                  required
                  className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Reason {stockAdjustment.type === 'remove' ? '*' : ''}
                </label>
                <input
                  type="text"
                  value={stockAdjustment.reason}
                  onChange={(e) => setStockAdjustment(prev => ({ ...prev, reason: e.target.value }))}
                  required={stockAdjustment.type === 'remove'}
                  placeholder={stockAdjustment.type === 'add' ? 'e.g., New delivery' : 'e.g., Dispensed to patient'}
                  className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>
              {stockAdjustment.type === 'add' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Batch Number
                    </label>
                    <input
                      type="text"
                      value={stockAdjustment.batch_number}
                      onChange={(e) => setStockAdjustment(prev => ({ ...prev, batch_number: e.target.value }))}
                      className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Expiry Date
                    </label>
                    <input
                      type="date"
                      value={stockAdjustment.expiry_date}
                      onChange={(e) => setStockAdjustment(prev => ({ ...prev, expiry_date: e.target.value }))}
                      className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    />
                  </div>
                </>
              )}
              <div className="flex justify-end gap-3 pt-4 border-t dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => setShowStockModal(false)}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 text-white rounded-lg ${
                    stockAdjustment.type === 'add' 
                      ? 'bg-green-500 hover:bg-green-600' 
                      : 'bg-orange-500 hover:bg-orange-600'
                  }`}
                >
                  {stockAdjustment.type === 'add' ? 'Add Stock' : 'Remove Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Medicine Details Modal */}
      {showDetailsModal && selectedMedicine && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center sticky top-0 bg-white dark:bg-gray-800">
              <h2 className="text-lg font-semibold text-gray-800 dark:text-white">Medicine Details</h2>
              <button onClick={() => setShowDetailsModal(false)} className="text-gray-500 hover:text-gray-700">✕</button>
            </div>
            <div className="p-4 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-xl font-bold text-gray-800 dark:text-white">{selectedMedicine.name}</h3>
                  <p className="text-gray-600 dark:text-gray-400">{selectedMedicine.generic_name}</p>
                </div>
                {getStatusBadge(selectedMedicine.status)}
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Brand Name</p>
                  <p className="font-medium text-gray-800 dark:text-white">{selectedMedicine.brand_name || '-'}</p>
                </div>
                <div>
                  <p className="text-gray-500">Category</p>
                  <p className="font-medium text-gray-800 dark:text-white">{categories[selectedMedicine.category]}</p>
                </div>
                <div>
                  <p className="text-gray-500">Dosage Form</p>
                  <p className="font-medium text-gray-800 dark:text-white">{dosageForms[selectedMedicine.dosage_form]}</p>
                </div>
                <div>
                  <p className="text-gray-500">Strength</p>
                  <p className="font-medium text-gray-800 dark:text-white">{selectedMedicine.strength || '-'}</p>
                </div>
                <div>
                  <p className="text-gray-500">Current Stock</p>
                  <p className="font-medium text-gray-800 dark:text-white">{selectedMedicine.quantity} {selectedMedicine.unit}</p>
                </div>
                <div>
                  <p className="text-gray-500">Minimum Stock</p>
                  <p className="font-medium text-gray-800 dark:text-white">{selectedMedicine.minimum_stock} {selectedMedicine.unit}</p>
                </div>
                <div>
                  <p className="text-gray-500">Unit Price</p>
                  <p className="font-medium text-gray-800 dark:text-white">₱{parseFloat(selectedMedicine.unit_price || 0).toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-gray-500">Total Value</p>
                  <p className="font-medium text-gray-800 dark:text-white">₱{(selectedMedicine.quantity * parseFloat(selectedMedicine.unit_price || 0)).toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-gray-500">Expiry Date</p>
                  <p className={`font-medium ${isExpiringSoon(selectedMedicine.expiry_date) ? 'text-orange-600' : 'text-gray-800 dark:text-white'}`}>
                    {selectedMedicine.expiry_date ? new Date(selectedMedicine.expiry_date).toLocaleDateString() : '-'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500">Batch Number</p>
                  <p className="font-medium text-gray-800 dark:text-white">{selectedMedicine.batch_number || '-'}</p>
                </div>
                <div>
                  <p className="text-gray-500">Supplier</p>
                  <p className="font-medium text-gray-800 dark:text-white">{selectedMedicine.supplier || '-'}</p>
                </div>
                <div>
                  <p className="text-gray-500">Storage Location</p>
                  <p className="font-medium text-gray-800 dark:text-white">{selectedMedicine.storage_location || '-'}</p>
                </div>
                <div>
                  <p className="text-gray-500">Assigned RHU</p>
                  <p className="font-medium text-gray-800 dark:text-white">{selectedMedicine.rhu_assigned || '-'}</p>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                {selectedMedicine.requires_prescription && (
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">Requires Rx</span>
                )}
                {selectedMedicine.is_controlled && (
                  <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs">Controlled</span>
                )}
              </div>

              {selectedMedicine.description && (
                <div>
                  <p className="text-gray-500 text-sm">Description</p>
                  <p className="text-gray-800 dark:text-white">{selectedMedicine.description}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MedicinePage;
