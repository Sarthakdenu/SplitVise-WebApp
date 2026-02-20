import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  AreaChart, Area, PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  XAxis, YAxis, CartesianGrid, Legend
} from 'recharts';
import { useAuthStore } from '../store/authStore';
import { useAppStore } from '../store/appStore';
import api from '../services/api';
import { TrendingUp, TrendingDown, DollarSign, Users, ArrowUpRight, Clock } from 'lucide-react';
import { format } from 'date-fns';

const CATEGORY_COLORS = {
  food: '#6366f1',
  transport: '#ec4899',
  accommodation: '#10b981',
  entertainment: '#f59e0b',
  utilities: '#3b82f6',
  shopping: '#8b5cf6',
  health: '#ef4444',
  other: '#6b7280',
};

const StatCard = ({ title, value, subtitle, icon: Icon, color, trend }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    className="card p-6"
  >
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
        <p className={`text-2xl font-bold mt-1 ${color}`}>
          ${Math.abs(value || 0).toFixed(2)}
        </p>
        {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
      </div>
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
        color.includes('emerald') ? 'bg-emerald-50 dark:bg-emerald-500/10'
        : color.includes('rose') ? 'bg-rose-50 dark:bg-rose-500/10'
        : 'bg-primary-50 dark:bg-primary-500/10'
      }`}>
        <Icon size={22} className={color} />
      </div>
    </div>
  </motion.div>
);

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { groups } = useAppStore();
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState(null);
  const [balances, setBalances] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashRes, balRes] = await Promise.all([
          api.get('/users/dashboard'),
          api.get('/expenses/my-balances'),
        ]);
        setDashboard(dashRes.data);
        setBalances(balRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const monthlyData = dashboard?.monthlyBreakdown?.map((m) => ({
    month: m.month?.slice(5), // Show month number only
    total: parseFloat(m.total?.toFixed(2) || 0),
  })) || [];

  const categoryData = dashboard?.categoryBreakdown || [];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Here's your expense overview</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Balance"
          value={balances?.netBalance || 0}
          subtitle={balances?.netBalance >= 0 ? 'You are owed overall' : 'You owe overall'}
          icon={DollarSign}
          color={balances?.netBalance >= 0 ? 'text-emerald-500' : 'text-rose-500'}
        />
        <StatCard
          title="You Are Owed"
          value={balances?.totalOwed || 0}
          subtitle="People owe you"
          icon={TrendingUp}
          color="text-emerald-500"
        />
        <StatCard
          title="You Owe"
          value={balances?.totalOwe || 0}
          subtitle="You owe others"
          icon={TrendingDown}
          color="text-rose-500"
        />
        <StatCard
          title="Active Groups"
          value={groups.length}
          subtitle={`${dashboard?.friendCount || 0} friends`}
          icon={Users}
          color="text-primary-500"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Trend */}
        <div className="lg:col-span-2 card p-6">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-6">Monthly Expenses</h2>
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" className="dark:stroke-[#2a2a40]" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v}`} />
                <Tooltip formatter={(v) => [`$${v}`, 'Total']} />
                <Area type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={2} fill="url(#colorTotal)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-gray-400 text-sm">
              No expense data yet
            </div>
          )}
        </div>

        {/* Category Breakdown */}
        <div className="card p-6">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-6">By Category</h2>
          {categoryData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                  <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={65} strokeWidth={2}>
                    {categoryData.map((entry, i) => (
                      <Cell key={i} fill={CATEGORY_COLORS[entry.name] || '#6b7280'} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `$${v.toFixed(2)}`} />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-4 space-y-2">
                {categoryData.slice(0, 4).map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: CATEGORY_COLORS[item.name] || '#6b7280' }} />
                      <span className="capitalize text-gray-600 dark:text-gray-400">{item.name}</span>
                    </div>
                    <span className="font-semibold text-gray-700 dark:text-gray-300">${item.value.toFixed(0)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-gray-400 text-sm">
              No category data yet
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Group Balances */}
        <div className="card p-6">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Group Balances</h2>
          <div className="space-y-3">
            {balances?.groupBalances?.length > 0 ? (
              balances.groupBalances.map(({ group, balance }) => (
                <div
                  key={group._id}
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-[#1e1e35] cursor-pointer transition-colors"
                  onClick={() => navigate(`/groups/${group._id}`)}
                >
                  <span className="font-medium text-sm text-gray-700 dark:text-gray-300">{group.name}</span>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-semibold ${balance >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {balance >= 0 ? '+' : ''}{balance.toFixed(2)}
                    </span>
                    <ArrowUpRight size={14} className="text-gray-300" />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-400 text-center py-6">Join or create a group to see balances</p>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card p-6">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Recent Activity</h2>
          <div className="space-y-3">
            {dashboard?.recentActivity?.length > 0 ? (
              dashboard.recentActivity.slice(0, 6).map((expense) => (
                <div key={expense._id} className="flex items-center gap-3 p-2">
                  <div className="w-9 h-9 rounded-full bg-primary-50 dark:bg-primary-500/10 flex items-center justify-center flex-shrink-0">
                    <DollarSign size={15} className="text-primary-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{expense.description}</p>
                    <p className="text-xs text-gray-400 flex items-center gap-1">
                      <Clock size={10} />
                      {format(new Date(expense.date), 'MMM d')} · {expense.groupId?.name}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex-shrink-0">
                    ${expense.amount.toFixed(2)}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-400 text-center py-6">No recent activity</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
