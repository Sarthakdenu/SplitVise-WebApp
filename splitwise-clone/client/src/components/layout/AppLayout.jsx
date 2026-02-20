import { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../store/authStore';
import { useAppStore } from '../../store/appStore';
import api from '../../services/api';
import {
  LayoutDashboard, Users, Activity, User, LogOut,
  Sun, Moon, Bell, Menu, X, Plus, DollarSign, ChevronRight
} from 'lucide-react';
import CreateGroupModal from '../group/CreateGroupModal';

export default function AppLayout() {
  const { user, logout } = useAuthStore();
  const { groups, setGroups, darkMode, toggleDarkMode, sidebarOpen, toggleSidebar, notifications } = useAppStore();
  const navigate = useNavigate();
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const { data } = await api.get('/groups');
        setGroups(data.groups);
      } catch {}
    };
    fetchGroups();
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/friends', icon: Users, label: 'Friends' },
    { to: '/activity', icon: Activity, label: 'Activity' },
    { to: '/profile', icon: User, label: 'Profile' },
  ];

  const categoryIcons = {
    trip: '✈️', home: '🏠', couple: '💑', friends: '👥', office: '🏢', other: '📦'
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-[#0d0d16] overflow-hidden">
      {/* Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed lg:relative z-30 h-full w-72 bg-white dark:bg-[#111120] border-r border-gray-100 dark:border-[#1e1e35] flex flex-col"
          >
            {/* Logo */}
            <div className="p-6 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-purple-600 rounded-xl flex items-center justify-center">
                  <DollarSign size={18} className="text-white" />
                </div>
                <span className="text-xl font-bold gradient-text">SplitEase</span>
              </div>
              <button
                onClick={toggleSidebar}
                className="lg:hidden p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-[#1e1e35] text-gray-400"
              >
                <X size={18} />
              </button>
            </div>

            {/* Main Nav */}
            <nav className="px-3 space-y-1">
              {navItems.map(({ to, icon: Icon, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `nav-item ${isActive ? 'active' : ''}`
                  }
                >
                  <Icon size={18} />
                  {label}
                </NavLink>
              ))}
            </nav>

            {/* Groups Section */}
            <div className="mt-6 px-3 flex-1 overflow-y-auto">
              <div className="flex items-center justify-between mb-2 px-2">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Groups</span>
                <button
                  onClick={() => setShowCreateGroup(true)}
                  className="w-6 h-6 rounded-lg bg-primary-100 dark:bg-primary-500/10 text-primary-600 dark:text-primary-400
                             flex items-center justify-center hover:bg-primary-200 dark:hover:bg-primary-500/20 transition-colors"
                >
                  <Plus size={12} />
                </button>
              </div>
              <div className="space-y-0.5">
                {groups.map((group) => (
                  <NavLink
                    key={group._id}
                    to={`/groups/${group._id}`}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-all
                       ${isActive
                        ? 'bg-primary-50 dark:bg-primary-500/10 text-primary-600 dark:text-primary-400'
                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-[#1e1e35] hover:text-gray-900 dark:hover:text-white'
                      }`
                    }
                  >
                    <span className="text-base">{categoryIcons[group.category] || '📦'}</span>
                    <span className="flex-1 truncate">{group.name}</span>
                    <ChevronRight size={14} className="opacity-30" />
                  </NavLink>
                ))}
                {groups.length === 0 && (
                  <p className="text-xs text-gray-400 px-3 py-4 text-center">
                    No groups yet. Create one!
                  </p>
                )}
              </div>
            </div>

            {/* Bottom User */}
            <div className="p-4 border-t border-gray-100 dark:border-[#1e1e35]">
              <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 dark:hover:bg-[#1e1e35] cursor-pointer"
                onClick={() => navigate('/profile')}>
                <img
                  src={user?.avatar || `https://ui-avatars.com/api/?name=${user?.name}&background=6366f1&color=fff`}
                  alt={user?.name}
                  className="w-9 h-9 rounded-full object-cover ring-2 ring-primary-200 dark:ring-primary-500/30"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate text-gray-900 dark:text-white">{user?.name}</p>
                  <p className="text-xs text-gray-400 truncate">{user?.email}</p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); handleLogout(); }}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                >
                  <LogOut size={15} />
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/30 z-20"
          onClick={toggleSidebar}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-16 bg-white dark:bg-[#111120] border-b border-gray-100 dark:border-[#1e1e35] flex items-center justify-between px-6 flex-shrink-0">
          <button
            onClick={toggleSidebar}
            className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-[#1e1e35] text-gray-500 dark:text-gray-400 transition-colors"
          >
            <Menu size={20} />
          </button>

          <div className="flex items-center gap-2">
            {/* Dark mode */}
            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-[#1e1e35] text-gray-500 dark:text-gray-400 transition-colors"
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-[#1e1e35] text-gray-500 dark:text-gray-400 transition-colors relative"
              >
                <Bell size={18} />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full" />
                )}
              </button>

              <AnimatePresence>
                {showNotifications && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="absolute right-0 top-12 w-72 card p-2 z-50"
                  >
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 py-2">Notifications</p>
                    {notifications.length === 0 ? (
                      <p className="text-sm text-gray-400 text-center py-6">All caught up! 🎉</p>
                    ) : (
                      notifications.slice(0, 10).map((n) => (
                        <div key={n.id} className="px-3 py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-[#1e1e35] text-sm">
                          {n.message}
                        </div>
                      ))
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>

      {/* Modals */}
      <CreateGroupModal open={showCreateGroup} onClose={() => setShowCreateGroup(false)} />
    </div>
  );
}
