import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  CheckSquare,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Search,
  Settings,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import Avatar from '../components/ui/Avatar';
import SystemBanner from '../components/ui/SystemBanner';
import ActivityFeedColumn from '../components/dashboard/ActivityFeedColumn';

export default function AppLayout() {
  const { user, isAdmin, logout } = useAuth();
  const { unreadNotifications, connected } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const showActivityColumn =
    location.pathname === '/' || location.pathname === '/dashboard' || location.pathname === '/tasks';

  useEffect(() => {
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  }, [location.pathname]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/tasks?search=${encodeURIComponent(q)}` : '/tasks');
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/tasks', label: 'Tasks', icon: CheckSquare },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadNotifications },
    { to: '/chat', label: 'Chat', icon: MessageSquare },
    ...(isAdmin ? [{ to: '/users', label: 'Users', icon: Users }] : []),
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const mobileTabs = [
    { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
    { to: '/tasks', label: 'Tasks', icon: CheckSquare },
    { to: '/chat', label: 'Chat', icon: MessageSquare },
    { to: '/notifications', label: 'Alerts', icon: Bell, badge: unreadNotifications },
    { to: '/profile', label: 'Profile', icon: UserIcon },
  ];

  return (
    <div className="min-h-screen bg-sand flex flex-col pb-20 md:pb-0">
      <SystemBanner />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-line h-16 px-4 lg:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="md:hidden w-11 h-11 rounded-full flex items-center justify-center hover:bg-sand text-ink"
          >
            <Menu className="w-5 h-5" />
          </button>

          <NavLink to="/dashboard" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-ink text-white flex items-center justify-center font-bold text-sm">
              PW
            </div>
            <span className="text-base sm:text-lg font-bold text-ink tracking-tight">PulseWorks</span>
          </NavLink>
        </div>

        {/* Search Input */}
        <form onSubmit={handleSearchSubmit} className="hidden sm:flex flex-1 max-w-md mx-4">
          <label htmlFor="global-task-search" className="sr-only">
            Search tasks by title
          </label>
          <div className="relative w-full">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="global-task-search"
              name="globalSearch"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks by title..."
              className="w-full h-10 pl-10 pr-4 rounded-full bg-sand border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-ink focus:bg-white transition-colors"
            />
          </div>
        </form>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <span
            title={connected ? 'Real-time connected' : 'Real-time reconnecting'}
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border border-line ${
              connected ? 'bg-mint-soft text-ink' : 'bg-sand text-muted'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-mint' : 'bg-muted'}`} />
            {connected ? 'Live' : 'Offline'}
          </span>

          <NavLink
            to="/notifications"
            aria-label="Notifications"
            className="relative w-11 h-11 rounded-full bg-sand hover:bg-line/70 flex items-center justify-center text-ink transition-colors"
          >
            <Bell className="w-5 h-5" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-coral text-white text-[10px] font-semibold flex items-center justify-center">
                {unreadNotifications > 99 ? '99+' : unreadNotifications}
              </span>
            )}
          </NavLink>

          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((v) => !v)}
              aria-label="Account menu"
              className="flex items-center gap-2.5 p-1 pr-2 rounded-full hover:bg-sand transition-colors"
            >
              <Avatar name={user?.name} size="sm" isOnline={connected} showStatus />
              <div className="hidden lg:block text-left">
                <p className="text-xs font-semibold text-ink leading-tight">{user?.name}</p>
                <p className="text-[11px] text-muted capitalize leading-tight">{user?.role}</p>
              </div>
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-white rounded-card border border-line p-2 z-40">
                <div className="px-3 py-2 border-b border-line mb-1">
                  <p className="text-xs font-semibold text-ink truncate">{user?.name}</p>
                  <p className="text-[11px] text-muted truncate">{user?.email}</p>
                </div>
                <NavLink
                  to="/profile"
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-ink hover:bg-sand"
                >
                  <UserIcon className="w-4 h-4" />
                  Profile
                </NavLink>
                <NavLink
                  to="/settings"
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-ink hover:bg-sand"
                >
                  <Settings className="w-4 h-4" />
                  Settings
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-coral hover:bg-coral-soft/50"
                >
                  <LogOut className="w-4 h-4" />
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Shell */}
      <div className="flex-1 flex max-w-[1600px] w-full mx-auto">
        {/* Desktop & Tablet Sidebar */}
        <aside className="hidden md:flex flex-col w-20 lg:w-60 shrink-0 bg-white border-r border-line p-3 lg:p-4 gap-1.5">
          <nav className="flex-1 space-y-1.5" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center justify-center lg:justify-between gap-3 h-11 px-3.5 rounded-full text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-ink text-white'
                        : 'text-ink hover:bg-sand'
                    }`
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="hidden lg:inline">{item.label}</span>
                  </span>
                  {item.badge > 0 && (
                    <span className="hidden lg:inline-flex min-w-[20px] h-5 px-1.5 rounded-full bg-coral text-white text-[11px] font-semibold items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center lg:justify-start gap-3 h-11 px-3.5 rounded-full text-sm font-medium text-ink hover:bg-coral-soft transition-colors"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span className="hidden lg:inline">Log out</span>
          </button>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>

        {/* Right Activity Column (Desktop XL on Dashboard & Tasks) */}
        {showActivityColumn && (
          <aside className="hidden xl:block w-80 shrink-0 border-l border-line bg-white/60 p-5">
            <ActivityFeedColumn />
          </aside>
        )}
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden bg-ink/40 flex">
          <div className="w-72 bg-white h-full p-5 flex flex-col border-r border-line">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-line">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-ink text-white flex items-center justify-center font-bold text-xs">
                  PW
                </div>
                <span className="font-bold text-ink">PulseWorks AI</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="w-10 h-10 rounded-full bg-sand flex items-center justify-center text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="flex-1 space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center justify-between h-11 px-4 rounded-full text-sm font-medium ${
                        isActive ? 'bg-ink text-white' : 'text-ink hover:bg-sand'
                      }`
                    }
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-5 h-5" />
                      {item.label}
                    </span>
                    {item.badge > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-coral text-white text-xs font-semibold">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-3 h-11 px-4 rounded-full text-sm font-medium text-ink bg-coral-soft"
            >
              <LogOut className="w-5 h-5" />
              Log out
            </button>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-line h-16 px-2 flex items-center justify-around"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center min-w-[56px] h-12 rounded-2xl text-[11px] font-medium transition-colors ${
                  isActive ? 'text-ink bg-peach-soft px-3' : 'text-muted'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{tab.label}</span>
              {tab.badge > 0 && (
                <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-coral" />
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
