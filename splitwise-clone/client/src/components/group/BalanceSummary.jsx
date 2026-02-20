import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuthStore } from '../../store/authStore';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { ArrowRight, Check, Loader2, TrendingUp, TrendingDown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export default function BalanceSummary({ balances, members, groupId }) {
  const { user } = useAuthStore();
  const [suggestions, setSuggestions] = useState([]);
  const [settling, setSettling] = useState(null);
  const [showSettleModal, setShowSettleModal] = useState(null);

  useEffect(() => {
    const fetchSuggestions = async () => {
      try {
        const { data } = await api.get(`/settlements/group/${groupId}/suggestions`);
        setSuggestions(data.suggestions);
      } catch {}
    };
    fetchSuggestions();
  }, [groupId]);

  const handleSettle = async (suggestion) => {
    setSettling(suggestion.from?._id);
    try {
      await api.post('/settlements', {
        toUser: suggestion.to._id,
        amount: suggestion.amount,
        groupId,
        paymentMethod: 'other',
      });
      toast.success(`Settlement of $${suggestion.amount} recorded!`);
      setSuggestions((prev) => prev.filter((s) => s !== suggestion));
    } catch {
      toast.error('Failed to record settlement');
    }
    setSettling(null);
  };

  const memberMap = {};
  members?.forEach(({ user: m }) => { memberMap[m._id] = m; });

  const netBalanceData = balances?.netBalances
    ? Object.entries(balances.netBalances).map(([userId, balance]) => ({
        name: memberMap[userId]?.name?.split(' ')[0] || userId.slice(-4),
        balance: parseFloat(balance.toFixed(2)),
      }))
    : [];

  if (!balances) {
    return (
      <div className="card p-8 text-center text-gray-400">
        <p>Loading balances...</p>
      </div>
    );
  }

  const myBalance = balances?.netBalances?.[user?._id] || 0;

  return (
    <div className="space-y-5">
      {/* My Balance Card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className={`card p-6 border-2 ${
          myBalance >= 0
            ? 'border-emerald-200 dark:border-emerald-500/30'
            : 'border-rose-200 dark:border-rose-500/30'
        }`}
      >
        <div className="flex items-center gap-4">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
            myBalance >= 0 ? 'bg-emerald-50 dark:bg-emerald-500/10' : 'bg-rose-50 dark:bg-rose-500/10'
          }`}>
            {myBalance >= 0 ? (
              <TrendingUp size={24} className="text-emerald-500" />
            ) : (
              <TrendingDown size={24} className="text-rose-500" />
            )}
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Your balance in this group</p>
            <p className={`text-3xl font-bold mt-0.5 ${myBalance >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {myBalance >= 0 ? '+' : ''}${myBalance.toFixed(2)}
            </p>
            <p className="text-sm text-gray-400 mt-0.5">
              {myBalance > 0 ? 'You are owed money' : myBalance < 0 ? 'You owe money' : 'You\'re all settled up!'}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Balance Chart */}
      {netBalanceData.length > 0 && (
        <div className="card p-6">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Member Balances</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={netBalanceData}>
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v}`} />
              <Tooltip formatter={(v) => [`$${v}`, 'Balance']} />
              <Bar dataKey="balance" radius={[6, 6, 0, 0]}
                fill="#6366f1"
                className="fill-primary-500"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Settlement Suggestions */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">Suggested Settlements</h3>
          <span className="text-xs text-gray-400 bg-gray-100 dark:bg-[#2a2a40] px-2 py-1 rounded-full">
            Simplified · {suggestions.length} transactions
          </span>
        </div>

        {suggestions.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Check size={20} className="text-emerald-500" />
            </div>
            <p className="font-semibold text-gray-700 dark:text-gray-300">All settled up!</p>
            <p className="text-sm text-gray-400 mt-1">No outstanding balances in this group</p>
          </div>
        ) : (
          <div className="space-y-3">
            {suggestions.map((s, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-[#111120] rounded-xl"
              >
                <img
                  src={s.from?.avatar || `https://ui-avatars.com/api/?name=${s.from?.name}&background=ec4899&color=fff`}
                  alt={s.from?.name}
                  className="w-9 h-9 rounded-full flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                    <span className="text-rose-500">{s.from?.name}</span>
                    {' pays '}
                    <span className="text-emerald-500">{s.to?.name}</span>
                  </p>
                </div>
                <ArrowRight size={16} className="text-gray-300 flex-shrink-0" />
                <span className="text-lg font-bold text-gray-900 dark:text-white">${s.amount.toFixed(2)}</span>

                {(s.from?._id === user?._id) && (
                  <button
                    onClick={() => handleSettle(s)}
                    disabled={settling === s.from?._id}
                    className="btn-primary py-2 px-3 text-xs flex items-center gap-1.5"
                  >
                    {settling === s.from?._id ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <Check size={12} />
                    )}
                    Pay
                  </button>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
