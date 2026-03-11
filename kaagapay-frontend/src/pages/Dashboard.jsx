import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { activityLogService, appointmentService, recordService } from '../services';
import { Card, GradientCard, Badge, Avatar, Skeleton, Button, Progress } from '../components/ui';

// ================================
// ICONS
// ================================
const Icons = {
  users: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  calendar: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  clipboard: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
    </svg>
  ),
  clock: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  chart: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  ),
  arrowRight: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
    </svg>
  ),
  plus: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
    </svg>
  ),
  sparkles: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
    </svg>
  ),
  heart: (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  ),
  // New icons for flowchart features
  announcement: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
    </svg>
  ),
  events: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  telemedicine: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  ),
  sms: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
  ),
  queue: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
    </svg>
  ),
};

// ================================
// STAT CARD COMPONENT
// ================================
const StatCard = ({ title, value, icon, color, trend, trendValue }) => {
  const colorStyles = {
    primary: {
      gradient: 'from-primary-500 to-primary-600',
      iconBg: 'bg-primary-400/20',
      text: 'text-primary-600',
    },
    secondary: {
      gradient: 'from-secondary-500 to-secondary-600',
      iconBg: 'bg-secondary-400/20',
      text: 'text-secondary-600',
    },
    accent: {
      gradient: 'from-accent-500 to-accent-600',
      iconBg: 'bg-accent-400/20',
      text: 'text-accent-600',
    },
    danger: {
      gradient: 'from-purple-500 to-purple-600',
      iconBg: 'bg-purple-400/20',
      text: 'text-purple-600',
    },
  };

  const styles = colorStyles[color] || colorStyles.primary;

  return (
    <Card className="group relative overflow-hidden" hover>
      {/* Decorative gradient blob */}
      <div className={`absolute -top-8 -right-8 w-24 h-24 bg-gradient-to-br ${styles.gradient} rounded-full opacity-10 group-hover:scale-150 transition-transform duration-700`} />
      
      <div className="relative">
        <div className="flex items-center justify-between mb-2">
          <div className={`${styles.iconBg} p-2 rounded-lg`}>
            <span className={styles.text}>{icon}</span>
          </div>
          {trend && (
            <Badge variant={trend === 'up' ? 'success' : 'danger'} size="sm">
              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                  d={trend === 'up' ? 'M5 10l7-7m0 0l7 7m-7-7v18' : 'M19 14l-7 7m0 0l-7-7m7 7V3'} 
                />
              </svg>
              {trendValue}
            </Badge>
          )}
        </div>
        
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-0.5">{title}</p>
        <p className="text-xl font-bold text-gray-900">{value}</p>
      </div>
    </Card>
  );
};

// ================================
// QUICK ACTION CARD
// ================================
const QuickActionCard = ({ to, icon, title, description, color }) => {
  const colors = {
    primary: 'from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700',
    secondary: 'from-secondary-500 to-secondary-600 hover:from-secondary-600 hover:to-secondary-700',
    accent: 'from-accent-500 to-accent-600 hover:from-accent-600 hover:to-accent-700',
  };

  return (
    <Link
      to={to}
      className={`
        group relative overflow-hidden
        flex items-center gap-2 p-3
        bg-gradient-to-r ${colors[color]}
        rounded-lg text-white
        transform hover:-translate-y-1 hover:shadow-lg
        transition-all duration-300
      `}
    >
      {/* Background decoration */}
      <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
      
      <div className="relative flex-shrink-0 p-1.5 bg-white/20 rounded-lg backdrop-blur-sm">
        {icon}
      </div>
      
      <div className="relative flex-1 min-w-0">
        <h3 className="font-semibold text-sm truncate">{title}</h3>
        <p className="text-xs text-white/80 truncate">{description}</p>
      </div>
      
      <div className="relative flex-shrink-0 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all">
        {Icons.arrowRight}
      </div>
    </Link>
  );
};

// ================================
// MAIN DASHBOARD
// ================================
const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recentAppointments, setRecentAppointments] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch stats for staff/admin
        if (user?.role === 'staff' || user?.role === 'admin' || user?.role === 'super_admin') {
          const response = await activityLogService.getDashboardStats();
          setStats(response.data?.stats || response.stats);
        }
        
        // Fetch recent appointments
        try {
          const appointmentsRes = await appointmentService.getAll({ limit: 3 });
          setRecentAppointments(appointmentsRes.data?.data || []);
        } catch (e) {
          console.log('Could not fetch appointments');
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="h-36 rounded-2xl overflow-hidden">
          <Skeleton variant="card" className="h-full" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} variant="card" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Welcome Banner */}
      <GradientCard 
        gradient="from-primary-600 via-primary-500 to-secondary-500"
        className="relative overflow-hidden"
      >
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -right-20 w-60 h-60 bg-white/10 rounded-full blur-3xl animate-float" />
          <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-white/10 rounded-full blur-2xl animate-float" style={{ animationDelay: '2s' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-radial from-white/5 to-transparent rounded-full" />
        </div>
        
        <div className="relative p-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <p className="text-primary-100 text-xs mb-0.5">{getGreeting()},</p>
              <h1 className="text-xl md:text-2xl font-bold mb-0.5">{user?.name || 'User'}!</h1>
              <p className="text-primary-100 max-w-md text-xs">
                {user?.role === 'admin' || user?.role === 'super_admin'
                  ? 'Here\'s your system overview. Everything looks great today!'
                  : 'Welcome to your health dashboard. Let\'s take care of your wellness.'}
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <Link to="/appointments">
                <Button 
                  variant="secondary" 
                  className="bg-white/20 border-white/30 text-white hover:bg-white/30 text-xs"
                  icon={Icons.plus}
                >
                  New Appointment
                </Button>
              </Link>
            </div>
          </div>
          
          {/* Quick stats in banner */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3 pt-3 border-t border-white/20">
            <div>
              <p className="text-primary-200 text-xs">Today's Date</p>
              <p className="text-sm font-bold">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</p>
            </div>
            <div>
              <p className="text-primary-200 text-xs">Your Role</p>
              <p className="text-sm font-bold capitalize">{user?.role?.replace('_', ' ')}</p>
            </div>
            <div>
              <p className="text-primary-200 text-xs">RHU Assignment</p>
              <p className="text-sm font-bold">{user?.rhu_assigned || 'Not Assigned'}</p>
            </div>
            <div>
              <p className="text-primary-200 text-xs">Status</p>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
                <p className="text-sm font-bold">Active</p>
              </div>
            </div>
          </div>
        </div>
      </GradientCard>

      {/* Stats Cards - Show for staff/admin */}
      {(user?.role === 'staff' || user?.role === 'admin' || user?.role === 'super_admin') && stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            title="Total Users" 
            value={stats?.total_users || 0}
            icon={Icons.users}
            color="primary"
            trend="up"
            trendValue="+12%"
          />
          <StatCard 
            title="Appointments" 
            value={stats?.total_appointments || 0}
            icon={Icons.calendar}
            color="secondary"
            trend="up"
            trendValue="+8%"
          />
          <StatCard 
            title="Health Records" 
            value={stats?.total_records || 0}
            icon={Icons.clipboard}
            color="accent"
          />
          <StatCard 
            title="Pending Tasks" 
            value={(stats?.pending_appointments || 0) + (stats?.pending_records || 0)}
            icon={Icons.clock}
            color="danger"
          />
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Quick Actions / Left Column */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <span className="text-primary-600">{Icons.sparkles}</span>
              Quick Actions
            </h2>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* User Features from Flowchart */}
            <QuickActionCard
              to="/appointments"
              icon={Icons.announcement}
              title="Announcements"
              description="View and receive announcements"
              color="primary"
            />
            <QuickActionCard
              to="/appointments"
              icon={Icons.events}
              title="Programs & Events"
              description="Register to programs and events"
              color="secondary"
            />
            <QuickActionCard
              to="/appointments"
              icon={Icons.telemedicine}
              title="Telemedicine"
              description="Access to consultations"
              color="accent"
            />
            <QuickActionCard
              to="/settings"
              icon={Icons.sms}
              title="SMS Notifications"
              description="Program follow-up notifications"
              color="primary"
            />
            <QuickActionCard
              to="/appointments"
              icon={Icons.queue}
              title="Queue Status"
              description="Check and view queue status"
              color="secondary"
            />
            <QuickActionCard
              to="/records"
              icon={Icons.clipboard}
              title="Health Records"
              description="Access your medical records"
              color="accent"
            />
          </div>

          {/* Recent Appointments */}
          <Card padding="p-0" className="overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-bold text-sm text-gray-900 flex items-center gap-2">
                {Icons.calendar}
                Recent Appointments
              </h3>
              <Link to="/appointments" className="text-primary-600 hover:text-primary-700 text-xs font-medium flex items-center gap-1">
                View All
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
            
            <div className="divide-y divide-gray-100">
              {recentAppointments.length > 0 ? (
                recentAppointments.map((apt) => (
                  <div key={apt.id} className="p-3 hover:bg-gray-50 transition-colors flex items-center gap-3">
                    <div className="bg-primary-100 text-primary-600 p-1.5 rounded-lg">
                      {Icons.calendar}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-gray-900">{apt.purpose || 'Appointment'}</p>
                      <p className="text-xs text-gray-500">{formatDate(apt.scheduled_date)}</p>
                    </div>
                    <Badge variant={apt.status === 'confirmed' ? 'success' : apt.status === 'pending' ? 'warning' : 'default'}>
                      {apt.status}
                    </Badge>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-gray-500">
                  <p className="text-sm">No recent appointments</p>
                  <Link to="/appointments" className="text-primary-600 hover:underline text-xs">
                    Book an appointment
                  </Link>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          {/* User Profile Card */}
          <Card className="text-center">
            <Avatar 
              name={user?.name} 
              size="xl" 
              status="online"
              className="mx-auto mb-2"
            />
            <h3 className="font-bold text-lg text-gray-900 mb-0.5">{user?.name}</h3>
            <p className="text-gray-500 text-sm mb-2">{user?.email}</p>
            <div className="flex justify-center gap-1">
              <Badge variant="primary" className="capitalize text-xs">{user?.role?.replace('_', ' ')}</Badge>
              {user?.rhu_assigned && (
                <Badge variant="success" className="text-xs">{user?.rhu_assigned}</Badge>
              )}
            </div>
            
            <div className="mt-4 pt-4 border-t border-gray-100">
              <Link to="/profile">
                <Button variant="secondary" size="sm" className="w-full text-sm">
                  View Profile
                </Button>
              </Link>
            </div>
          </Card>

          {/* Health Tips Card */}
          <Card className="bg-gradient-to-br from-green-50 to-primary-50 border-green-200">
            <div className="flex items-start gap-2 mb-2">
              <div className="bg-green-100 text-green-600 p-1.5 rounded-lg">
                <span className="text-red-500">{Icons.heart}</span>
              </div>
              <div>
                <h3 className="font-bold text-sm text-gray-900">Health Tip</h3>
                <p className="text-xs text-gray-500">Daily Wellness</p>
              </div>
            </div>
            <p className="text-gray-700 text-xs leading-relaxed">
              Remember to stay hydrated! Drinking 8 glasses of water daily helps maintain energy levels and supports overall health.
            </p>
          </Card>

          {/* System Status - For Admins */}
          {(user?.role === 'admin' || user?.role === 'super_admin') && (
            <Card>
              <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
                {Icons.chart}
                System Status
              </h3>
              
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-0.5">
                    <span className="text-gray-600">Server Health</span>
                    <span className="text-green-600 font-medium">Excellent</span>
                  </div>
                  <Progress value={95} color="success" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-0.5">
                    <span className="text-gray-600">Database Usage</span>
                    <span className="text-gray-600 font-medium">42%</span>
                  </div>
                  <Progress value={42} color="primary" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-0.5">
                    <span className="text-gray-600">API Requests Today</span>
                    <span className="text-gray-600 font-medium">1,234</span>
                  </div>
                  <Progress value={68} color="secondary" />
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
