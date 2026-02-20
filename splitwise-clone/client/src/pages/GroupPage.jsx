import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAppStore } from '../store/appStore';
import { useAuthStore } from '../store/authStore';
import api from '../services/api';
import { joinGroup } from '../services/socket';
import toast from 'react-hot-toast';
import AddExpenseModal from '../components/expense/AddExpenseModal';
import ExpenseList from '../components/expense/ExpenseList';
import GroupChat from '../components/chat/GroupChat';
import BalanceSummary from '../components/group/BalanceSummary';
import GroupSettings from '../components/group/GroupSettings';
import { Plus, MessageSquare, DollarSign, BarChart3, Settings } from 'lucide-react';

const TABS = [
  { id: 'expenses', label: 'Expenses', icon: DollarSign },
  { id: 'balances', label: 'Balances', icon: BarChart3 },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function GroupPage() {
  const { id } = useParams();
  const { user } = useAuthStore();
  const { setCurrentGroup, currentGroup, expenses, setExpenses } = useAppStore();
  const [activeTab, setActiveTab] = useState('expenses');
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [balances, setBalances] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchGroup = async () => {
      setLoading(true);
      try {
        const [groupRes, expensesRes, balancesRes] = await Promise.all([
          api.get(`/groups/${id}`),
          api.get(`/expenses/group/${id}`),
          api.get(`/expenses/group/${id}/balances`),
        ]);
        setCurrentGroup(groupRes.data.group);
        setExpenses(expensesRes.data.expenses);
        setBalances(balancesRes.data.balances);
      } catch (err) {
        toast.error('Failed to load group');
      } finally {
        setLoading(false);
      }
    };

    fetchGroup();
    joinGroup(id);
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!currentGroup) {
    return (
      <div className="text-center py-16 text-gray-400">
        Group not found or you don't have access.
      </div>
    );
  }

  const categoryEmoji = {
    trip: '✈️', home: '🏠', couple: '💑', friends: '👥', office: '🏢', other: '📦'
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Group Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-6"
      >
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-br from-primary-400 to-purple-500 rounded-2xl flex items-center justify-center text-2xl shadow-md">
              {categoryEmoji[currentGroup.category] || '📦'}
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">{currentGroup.name}</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                {currentGroup.memberCount || currentGroup.members?.length} members · 
                ${currentGroup.totalExpense?.toFixed(2) || '0.00'} total
              </p>
              {currentGroup.description && (
                <p className="text-sm text-gray-400 mt-1">{currentGroup.description}</p>
              )}
            </div>
          </div>

          <button
            onClick={() => setShowAddExpense(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus size={16} />
            Add Expense
          </button>
        </div>

        {/* Member Avatars */}
        <div className="mt-5 flex items-center gap-2">
          <div className="flex -space-x-2">
            {currentGroup.members?.slice(0, 6).map(({ user: member }) => (
              <img
                key={member._id}
                src={member.avatar || `https://ui-avatars.com/api/?name=${member.name}&background=6366f1&color=fff`}
                alt={member.name}
                title={member.name}
                className="w-8 h-8 rounded-full border-2 border-white dark:border-[#111120] object-cover"
              />
            ))}
            {currentGroup.members?.length > 6 && (
              <div className="w-8 h-8 rounded-full border-2 border-white dark:border-[#111120] bg-gray-100 dark:bg-[#2a2a40] flex items-center justify-center text-xs font-semibold text-gray-500">
                +{currentGroup.members.length - 6}
              </div>
            )}
          </div>
          <span className="text-sm text-gray-400">{currentGroup.members?.map(m => m.user.name).join(', ')}</span>
        </div>
      </motion.div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-[#1e1e35] p-1 rounded-2xl">
        {TABS.map(({ id: tabId, label, icon: Icon }) => (
          <button
            key={tabId}
            onClick={() => setActiveTab(tabId)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-medium transition-all
              ${activeTab === tabId
                ? 'bg-white dark:bg-[#1a1a2e] text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
              }`}
          >
            <Icon size={15} />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {activeTab === 'expenses' && (
          <ExpenseList expenses={expenses} groupId={id} members={currentGroup.members} />
        )}
        {activeTab === 'balances' && (
          <BalanceSummary balances={balances} members={currentGroup.members} groupId={id} />
        )}
        {activeTab === 'chat' && (
          <GroupChat groupId={id} members={currentGroup.members} />
        )}
        {activeTab === 'settings' && (
          <GroupSettings group={currentGroup} />
        )}
      </motion.div>

      {/* Add Expense Modal */}
      <AddExpenseModal
        open={showAddExpense}
        onClose={() => setShowAddExpense(false)}
        groupId={id}
        members={currentGroup.members}
      />
    </div>
  );
}
