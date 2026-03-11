import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminService, superAdminService, appointmentService } from '../services';

// ================================
// SVG ICONS
// ================================
const Icons = {
  // Admin Features (from flowchart)
  announcements: (
    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
    </svg>
  ),
  consultationReports: (
    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  ),
  patientQueue: (
    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  patientRegistration: (
    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
    </svg>
  ),
  telemedicine: (
    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  ),
  inventory: (
    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
    </svg>
  ),
  // Super Admin Features (from flowchart)
  manageAccounts: (
    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
  policies: (
    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  ),
  systemSettings: (
    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  ePrescription: (
    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
    </svg>
  ),
  // Common icons
  events: (
    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  sms: (
    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
  ),
  queue: (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
    </svg>
  ),
  chart: (
    <svg className="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  ),
  attendee: (
    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
    </svg>
  ),
  voice: (
    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
    </svg>
  ),
  chevronDown: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  ),
  plus: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
    </svg>
  ),
  shield: (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  ),
  crown: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3l3.5 7L12 6l3.5 4L19 3v14a2 2 0 01-2 2H7a2 2 0 01-2-2V3z" />
    </svg>
  ),
};

// ================================
// FEATURE CARD COMPONENT
// ================================
const FeatureCard = ({ icon, title, description, link, color = 'primary' }) => {
  const colorStyles = {
    primary: 'border-primary-200 hover:border-primary-400 hover:bg-primary-50',
    secondary: 'border-secondary-200 hover:border-secondary-400 hover:bg-secondary-50',
    accent: 'border-accent-200 hover:border-accent-400 hover:bg-accent-50',
  };

  const iconColors = {
    primary: 'text-primary-600 bg-primary-100',
    secondary: 'text-secondary-600 bg-secondary-100',
    accent: 'text-accent-600 bg-accent-100',
  };

  return (
    <Link
      to={link}
      className={`bg-white dark:bg-gray-800 rounded-xl border-2 ${colorStyles[color]} p-4 transition-all duration-200 hover:shadow-lg group block`}
    >
      <div className="flex flex-col items-center text-center">
        <div className={`${iconColors[color]} p-3 rounded-xl mb-3 group-hover:scale-110 transition-transform`}>
          {icon}
        </div>
        <h3 className="font-bold text-gray-900 dark:text-white text-sm mb-1">{title}</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 leading-tight">{description}</p>
      </div>
    </Link>
  );
};

// ================================
// ADMIN TOOL ITEM
// ================================
const AdminToolItem = ({ icon, title, description, link }) => (
  <Link
    to={link}
    className="flex items-start gap-3 p-3 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors group"
  >
    <div className="p-2 bg-primary-100 dark:bg-primary-900 rounded-lg text-primary-600 dark:text-primary-400 group-hover:scale-110 transition-transform">
      {icon}
    </div>
    <div className="flex-1">
      <h4 className="font-bold text-gray-900 dark:text-white text-sm">{title}</h4>
      <p className="text-xs text-gray-500 dark:text-gray-400">{description}</p>
    </div>
  </Link>
);

// ================================
// MAIN COMPONENT
// ================================
const AdminDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [admins, setAdmins] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedRHU1, setSelectedRHU1] = useState('RH1');
  const [selectedRHU2, setSelectedRHU2] = useState('RH2');
  const [queueData, setQueueData] = useState({ current: 67, yourQueue: 89 });
  const [showCreateAdmin, setShowCreateAdmin] = useState(false);
  const [newAdminData, setNewAdminData] = useState({
    name: '',
    email: '',
    password: '',
    phone_number: '',
    rhu_assigned: 'RHU1',
  });

  const isSuperAdmin = user?.role === 'super_admin';

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [dashboardRes] = await Promise.all([
        adminService.getDashboard(),
      ]);
      setStats(dashboardRes.data.stats);

      // Fetch upcoming appointments/events
      try {
        const appointmentsRes = await appointmentService.getAll({ status: 'scheduled', limit: 5 });
        const appointmentsList = appointmentsRes.data.appointments || appointmentsRes.data.data || [];
        setEvents(appointmentsList.slice(0, 5));
      } catch {
        // Use sample events if API fails
        setEvents([
          { id: 1, title: 'Vaccination Drive', date: '2026-02-17', status: 'ongoing' },
          { id: 2, title: 'Prenatal Checkup', date: '2026-04-06', status: 'upcoming' },
        ]);
      }

      if (isSuperAdmin) {
        const adminsRes = await superAdminService.getAllAdmins();
        setAdmins(adminsRes.data.admins || []);
      }
    } catch (error) {
      console.error('Failed to fetch admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    try {
      await superAdminService.createAdmin(newAdminData);
      setShowCreateAdmin(false);
      setNewAdminData({
        name: '',
        email: '',
        password: '',
        phone_number: '',
        rhu_assigned: 'RHU1',
      });
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to create admin');
    }
  };

  const handleRemoveAdmin = async (adminId) => {
    if (!confirm('Are you sure you want to remove admin privileges from this user?')) return;
    try {
      await superAdminService.removeAdmin(adminId);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to remove admin');
    }
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  };

  const getStatusBadge = (status) => {
    const statusLower = status?.toLowerCase() || '';
    if (statusLower === 'ongoing' || statusLower === 'in_progress') {
      return <span className="px-3 py-1 rounded-full text-xs font-bold bg-green-500 text-white">Ongoing</span>;
    }
    if (statusLower === 'upcoming' || statusLower === 'scheduled') {
      return <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500 text-white">Upcoming</span>;
    }
    if (statusLower === 'completed') {
      return <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-500 text-white">Completed</span>;
    }
    return <span className="px-3 py-1 rounded-full text-xs font-bold bg-gray-400 text-white">{status}</span>;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mb-4" />
        <p className="text-lg text-gray-600 dark:text-gray-300">Loading dashboard...</p>
      </div>
    );
  }

  // Feature cards configuration based on role (from flowchart)
  // Staff Admin (admin/staff): Manage operational tasks
  // Super Admin: System-level management and approvals
  const adminFeatureCards = [
    { icon: Icons.announcements, title: 'Announcements', description: 'Manage content announcements (Programs/Events)', link: '/announcements', color: 'primary' },
    { icon: Icons.consultationReports, title: 'Consultations', description: 'Manage patient consultations and telemedicine', link: '/consultations', color: 'secondary' },
    { icon: Icons.patientQueue, title: 'Patient Queue', description: 'Manage patient queue system', link: '/queue', color: 'primary' },
    { icon: Icons.patientRegistration, title: 'Patient Records', description: 'Access registered patient medical records', link: '/records', color: 'accent' },
    { icon: Icons.ePrescription, title: 'Prescriptions', description: 'Manage and issue e-prescriptions', link: '/prescriptions', color: 'secondary' },
    { icon: Icons.inventory, title: 'Inventory', description: 'View, update, add, or deduct inventory', link: '/inventory', color: 'primary' },
  ];

  const superAdminFeatureCards = [
    { icon: Icons.manageAccounts, title: 'Manage Accounts', description: 'Oversee and manage user accounts', link: '/users', color: 'primary' },
    { icon: Icons.policies, title: 'Policies & Approvals', description: 'View policies and approve admin requests', link: '/settings', color: 'secondary' },
    { icon: Icons.systemSettings, title: 'System Settings', description: 'Configure system-wide settings', link: '/settings', color: 'accent' },
    { icon: Icons.activityLog, title: 'Activity Logs', description: 'Monitor all system activity and logs', link: '/activity-logs', color: 'primary' },
  ];

  const featureCards = isSuperAdmin 
    ? [...superAdminFeatureCards, ...adminFeatureCards] 
    : adminFeatureCards;

  return (
    <div id="main-content" className="p-4 lg:p-6 space-y-5">
      {/* Welcome Banner */}
      <div className="relative bg-gradient-to-r from-primary-600 via-primary-500 to-secondary-500 rounded-2xl p-6 lg:p-8 overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="white" strokeWidth="0.5"/>
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#grid)" />
          </svg>
        </div>
        
        <div className="relative flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="text-white">
            <h1 className="text-2xl lg:text-3xl font-black mb-2">
              MALIGAYANG PAGDATING, {user?.name?.toUpperCase() || 'ADMIN'}!
            </h1>
            <p className="text-white/80 text-sm lg:text-base">
              {isSuperAdmin ? 'Super Admin Dashboard - Full System Control' : 'Admin Dashboard - System Management'}
            </p>
          </div>
          
          {/* Health Unit Illustration */}
          <div className="flex items-center gap-3 bg-white/20 backdrop-blur-sm rounded-xl px-4 py-3">
            <div className="bg-white rounded-lg p-2">
              <svg className="w-10 h-10 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div className="text-white">
              <p className="text-xs font-medium opacity-80">RURAL</p>
              <p className="text-sm font-bold">HEALTH UNIT</p>
            </div>
          </div>
        </div>
      </div>

      {/* Feature Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 lg:gap-4">
        {featureCards.map((card, index) => (
          <FeatureCard
            key={index}
            icon={card.icon}
            title={card.title}
            description={card.description}
            link={card.link}
            color={card.color}
          />
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left Column - Digital Queue & Events */}
        <div className="lg:col-span-2 space-y-5">
          {/* Digital Queue Section */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-primary-100 dark:bg-primary-900 rounded-lg">
                <span className="text-primary-600 dark:text-primary-400">{Icons.queue}</span>
              </div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">DIGITAL QUEUE</h2>
              
              {/* RHU Dropdowns */}
              <div className="flex gap-2 ml-auto">
                <div className="relative">
                  <select
                    value={selectedRHU1}
                    onChange={(e) => setSelectedRHU1(e.target.value)}
                    className="appearance-none bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-1.5 pr-8 text-sm font-medium text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="RH1">RH1</option>
                    <option value="RH2">RH2</option>
                    <option value="RH3">RH3</option>
                  </select>
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                    {Icons.chevronDown}
                  </div>
                </div>
                <div className="relative">
                  <select
                    value={selectedRHU2}
                    onChange={(e) => setSelectedRHU2(e.target.value)}
                    className="appearance-none bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-1.5 pr-8 text-sm font-medium text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="RH1">RH1</option>
                    <option value="RH2">RH2</option>
                    <option value="RH3">RH3</option>
                  </select>
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                    {Icons.chevronDown}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-6">
              {/* Queue Numbers */}
              <div className="flex-1 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-gray-600 dark:text-gray-400">CURRENT CUE NUMBER</span>
                  <span className="text-4xl font-black text-gray-900 dark:text-white">{queueData.current}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-gray-600 dark:text-gray-400">YOUR QUEUE</span>
                  <span className="text-4xl font-black text-primary-600 dark:text-primary-400">{queueData.yourQueue}</span>
                </div>
              </div>
              
              {/* Chart Visualization */}
              <div className="hidden sm:flex items-end gap-1 p-4 bg-gray-50 dark:bg-gray-700 rounded-xl">
                <div className="w-3 bg-primary-300 rounded-t" style={{ height: '30px' }}></div>
                <div className="w-3 bg-primary-400 rounded-t" style={{ height: '45px' }}></div>
                <div className="w-3 bg-primary-500 rounded-t" style={{ height: '35px' }}></div>
                <div className="w-3 bg-secondary-400 rounded-t" style={{ height: '55px' }}></div>
                <div className="w-3 bg-secondary-500 rounded-t" style={{ height: '40px' }}></div>
                <div className="w-3 bg-secondary-600 rounded-t" style={{ height: '60px' }}></div>
              </div>
            </div>
          </div>

          {/* Upcoming Events Table */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-secondary-100 dark:bg-secondary-900 rounded-lg">
                <span className="text-secondary-600 dark:text-secondary-400">{Icons.events}</span>
              </div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">UPCOMING EVENTS</h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-3 px-2 text-sm font-bold text-gray-700 dark:text-gray-300">EVENT NAME</th>
                    <th className="text-left py-3 px-2 text-sm font-bold text-gray-700 dark:text-gray-300">DATE</th>
                    <th className="text-center py-3 px-2 text-sm font-bold text-gray-700 dark:text-gray-300">STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {events.length > 0 ? events.map((event) => (
                    <tr key={event.id} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <td className="py-3 px-2">
                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                          {event.title || event.purpose || 'Event'}
                        </span>
                      </td>
                      <td className="py-3 px-2">
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {formatDate(event.date || event.appointment_date)}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-center">
                        {getStatusBadge(event.status)}
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-gray-500 dark:text-gray-400">
                        No upcoming events
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column - Administration Tools */}
        <div className="space-y-5">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-accent-100 dark:bg-accent-900 rounded-lg">
                <span className="text-accent-600 dark:text-accent-400">{Icons.shield}</span>
              </div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">ADMINISTRATION TOOLS</h2>
            </div>

            <div className="space-y-2">
              <AdminToolItem
                icon={Icons.sms}
                title="SMS NOTIFICATION"
                description="toggle notifications and reminders"
                link="/settings"
              />
              <AdminToolItem
                icon={Icons.attendee}
                title="ATTENDEE MANAGEMENT"
                description="Monitor and manage attendees"
                link="/users"
              />
              <AdminToolItem
                icon={Icons.voice}
                title="Voice Transcriber"
                description="convert audio to text"
                link="/settings"
              />
            </div>
          </div>

          {/* Quick Stats Card */}
          <div className="bg-gradient-to-br from-primary-500 to-secondary-600 rounded-2xl shadow-lg p-5 text-white">
            <h3 className="font-bold text-lg mb-4">Quick Stats</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-white/80 text-sm">Total Users</span>
                <span className="text-xl font-bold">{stats?.users?.total || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-white/80 text-sm">Active Today</span>
                <span className="text-xl font-bold">{stats?.users?.active || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-white/80 text-sm">Pending</span>
                <span className="text-xl font-bold">{stats?.appointments?.pending || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Super Admin Section */}
      {isSuperAdmin && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                <span className="text-purple-600 dark:text-purple-400">{Icons.crown}</span>
              </div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Admin Management</h2>
            </div>
            <button
              onClick={() => setShowCreateAdmin(true)}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors flex items-center gap-2"
            >
              {Icons.plus} Create Admin
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {admins.map((admin) => (
              <div key={admin.id} className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700 rounded-xl">
                <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center text-lg font-bold text-primary-600 dark:text-primary-300">
                  {admin.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{admin.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{admin.email}</p>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                  admin.role === 'super_admin'
                    ? 'bg-purple-100 text-purple-800'
                    : 'bg-primary-100 text-primary-800'
                }`}>
                  {admin.role === 'super_admin' ? 'Super' : 'Admin'}
                </span>
                {admin.role !== 'super_admin' && admin.id !== user?.id && (
                  <button
                    onClick={() => handleRemoveAdmin(admin.id)}
                    className="text-xs text-red-600 hover:text-red-700 font-medium"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Admin Modal */}
      {showCreateAdmin && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              {Icons.plus} Create New Admin
            </h2>
            <form onSubmit={handleCreateAdmin} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1">Name</label>
                <input
                  type="text"
                  value={newAdminData.name}
                  onChange={(e) => setNewAdminData(prev => ({ ...prev, name: e.target.value }))}
                  required
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:border-primary-500 focus:ring-2 focus:ring-primary-200 dark:bg-gray-700 dark:text-white dark:border-gray-600"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1">Email</label>
                <input
                  type="email"
                  value={newAdminData.email}
                  onChange={(e) => setNewAdminData(prev => ({ ...prev, email: e.target.value }))}
                  required
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:border-primary-500 focus:ring-2 focus:ring-primary-200 dark:bg-gray-700 dark:text-white dark:border-gray-600"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1">Password</label>
                <input
                  type="password"
                  value={newAdminData.password}
                  onChange={(e) => setNewAdminData(prev => ({ ...prev, password: e.target.value }))}
                  required
                  minLength={8}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:border-primary-500 focus:ring-2 focus:ring-primary-200 dark:bg-gray-700 dark:text-white dark:border-gray-600"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1">RHU</label>
                <select
                  value={newAdminData.rhu_assigned}
                  onChange={(e) => setNewAdminData(prev => ({ ...prev, rhu_assigned: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:border-primary-500 focus:ring-2 focus:ring-primary-200 dark:bg-gray-700 dark:text-white dark:border-gray-600"
                >
                  <option value="RHU1">RHU1</option>
                  <option value="RHU2">RHU2</option>
                </select>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 text-sm font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors"
                >
                  Create Admin
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateAdmin(false)}
                  className="flex-1 px-4 py-2 text-sm font-semibold text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors"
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

export default AdminDashboard;
