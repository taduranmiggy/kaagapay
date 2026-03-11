import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { reportService } from '../services';

const ReportsPage = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [activeReport, setActiveReport] = useState('daily');
  const [reportData, setReportData] = useState(null);
  const [filters, setFilters] = useState({
    date: new Date().toISOString().split('T')[0],
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    start_date: '',
    end_date: '',
    rhu: user?.rhu_assigned || '',
    barangay: '',
  });

  const isStaffOrAdmin = ['staff', 'admin', 'super_admin'].includes(user?.role);

  const reportTypes = [
    { id: 'daily', name: 'Daily Report', icon: 'calendar', description: 'Daily patient visits and services' },
    { id: 'monthly', name: 'Monthly Summary', icon: 'chart', description: 'Monthly statistics and trends' },
    { id: 'morbidity', name: 'Morbidity Report', icon: 'health', description: 'Disease cases and patterns' },
    { id: 'demographics', name: 'Demographics', icon: 'users', description: 'Population statistics' },
    { id: 'immunization', name: 'Immunization Coverage', icon: 'vaccine', description: 'Vaccination rates and coverage' },
    { id: 'maternal', name: 'Maternal Health', icon: 'mother', description: 'Prenatal and postnatal care' },
    { id: 'family-planning', name: 'Family Planning', icon: 'fp', description: 'FP acceptors and methods' },
  ];

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      let response;

      switch (activeReport) {
        case 'daily':
          response = await reportService.getDailyReport(filters.date);
          break;
        case 'monthly':
          response = await reportService.getMonthlyReport(filters.year, filters.month);
          break;
        case 'morbidity':
          response = await reportService.getMorbidityReport(filters);
          break;
        case 'demographics':
          response = await reportService.getDemographics(filters);
          break;
        case 'immunization':
          response = await reportService.getImmunizationCoverage(filters);
          break;
        case 'maternal':
          response = await reportService.getMaternalHealthReport(filters);
          break;
        case 'family-planning':
          response = await reportService.getFamilyPlanningReport(filters);
          break;
        default:
          break;
      }

      setReportData(response?.data?.data || null);
    } catch (error) {
      console.error('Failed to fetch report:', error);
    } finally {
      setLoading(false);
    }
  }, [activeReport, filters]);

  useEffect(() => {
    if (isStaffOrAdmin) {
      fetchReport();
    }
  }, [fetchReport, isStaffOrAdmin]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const handleExport = async (format) => {
    try {
      setLoading(true);
      let blob;
      
      if (format === 'pdf') {
        const response = await reportService.exportPdf(activeReport, filters);
        blob = response.data;
      } else {
        const response = await reportService.exportExcel(activeReport, filters);
        blob = response.data;
      }

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${activeReport}-report-${new Date().toISOString().split('T')[0]}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export report:', error);
      alert('Failed to export report');
    } finally {
      setLoading(false);
    }
  };

  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

  if (!isStaffOrAdmin) {
    return (
      <div className="p-6">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-800">You don't have permission to view reports.</p>
        </div>
      </div>
    );
  }

  const renderReportContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      );
    }

    if (!reportData) {
      return (
        <div className="text-center py-12 text-gray-500">
          <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p>No data available for the selected criteria</p>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Summary Cards */}
        {reportData.summary && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.entries(reportData.summary).map(([key, value]) => (
              <div key={key} className="bg-white rounded-lg border border-gray-200 p-4">
                <p className="text-sm text-gray-500 capitalize">{key.replace(/_/g, ' ')}</p>
                <p className="text-2xl font-bold text-gray-900">{typeof value === 'number' ? value.toLocaleString() : value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Data Table */}
        {reportData.data && reportData.data.length > 0 && (
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    {Object.keys(reportData.data[0]).map((header) => (
                      <th
                        key={header}
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                      >
                        {header.replace(/_/g, ' ')}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {reportData.data.map((row, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      {Object.values(row).map((cell, cellIdx) => (
                        <td key={cellIdx} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {typeof cell === 'object' ? JSON.stringify(cell) : cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Charts/Graphs Placeholder */}
        {reportData.charts && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {reportData.charts.map((chart, idx) => (
              <div key={idx} className="bg-white rounded-lg border border-gray-200 p-4">
                <h4 className="text-lg font-medium mb-4">{chart.title}</h4>
                <div className="h-64 flex items-center justify-center bg-gray-50 rounded">
                  <p className="text-gray-400">Chart: {chart.type}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
          <p className="text-gray-600">Generate and export RHU reports</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => handleExport('pdf')}
            disabled={loading || !reportData}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Export PDF
          </button>
          <button
            onClick={() => handleExport('excel')}
            disabled={loading || !reportData}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Export Excel
          </button>
        </div>
      </div>

      {/* Report Type Selection */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {reportTypes.map((report) => (
          <button
            key={report.id}
            onClick={() => setActiveReport(report.id)}
            className={`p-4 rounded-lg border text-center transition-all ${
              activeReport === report.id
                ? 'bg-primary-50 border-primary-500 text-primary-700'
                : 'bg-white border-gray-200 hover:border-primary-300'
            }`}
          >
            <span className="text-sm font-medium">{report.name}</span>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <h3 className="text-sm font-medium text-gray-700 mb-3">Filter Options</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {activeReport === 'daily' && (
            <div>
              <label className="block text-sm text-gray-600 mb-1">Date</label>
              <input
                type="date"
                name="date"
                value={filters.date}
                onChange={handleFilterChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          )}

          {activeReport === 'monthly' && (
            <>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Year</label>
                <select
                  name="year"
                  value={filters.year}
                  onChange={handleFilterChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  {years.map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Month</label>
                <select
                  name="month"
                  value={filters.month}
                  onChange={handleFilterChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  {months.map(m => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          {['morbidity', 'demographics', 'immunization', 'maternal', 'family-planning'].includes(activeReport) && (
            <>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Start Date</label>
                <input
                  type="date"
                  name="start_date"
                  value={filters.start_date}
                  onChange={handleFilterChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">End Date</label>
                <input
                  type="date"
                  name="end_date"
                  value={filters.end_date}
                  onChange={handleFilterChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-sm text-gray-600 mb-1">RHU</label>
            <select
              name="rhu"
              value={filters.rhu}
              onChange={handleFilterChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="">All RHUs</option>
              <option value="RHU1">RHU 1</option>
              <option value="RHU2">RHU 2</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">Barangay</label>
            <input
              type="text"
              name="barangay"
              value={filters.barangay}
              onChange={handleFilterChange}
              placeholder="Filter by barangay"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
        </div>

        <button
          onClick={fetchReport}
          className="mt-4 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
        >
          Generate Report
        </button>
      </div>

      {/* Report Content */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold mb-4">
          {reportTypes.find(r => r.id === activeReport)?.name}
        </h3>
        {renderReportContent()}
      </div>
    </div>
  );
};

export default ReportsPage;
