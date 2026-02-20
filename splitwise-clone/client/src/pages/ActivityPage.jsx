import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import api from '../services/api';
import { DollarSign, ArrowRight, Clock } from 'lucide-react';

const CATEGORY_ICONS = {
  food: '🍔', transport: '🚗', accommodation: '🏨',
  entertainment: '🎬', utilities: '⚡', shopping: '🛍️', health: '❤️', other: '📦'
};

export default function ActivityPage() {
  const [settlements, setSettlements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchActivity = async () => {
      try {
        const { data } = await api.get('/settlements/my');
        setSettlements(data.settlements);
      } catch {}
      setLoading(false);
    };
    fetchActivity();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Activity</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Your settlement history</p>
      </div>

      {settlements.length === 0 ? (
        <div className="card p-12 text-center">
          <Clock size={32} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500">No activity yet. Start splitting expenses with your groups!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {settlements.map((s, i) => (
            <motion.div
              key={s._id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="card p-4 flex items-center gap-4"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                <DollarSign size={18} className="text-emerald-500" />
              </div>
              <div className="flex-1 flex items-center gap-2">
                <div className="flex items-center gap-2">
                  <img
                    src={s.fromUser?.avatar || `https://ui-avatars.com/api/?name=${s.fromUser?.name}&background=ec4899&color=fff`}
                    className="w-7 h-7 rounded-full"
                    alt={s.fromUser?.name}
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{s.fromUser?.name}</span>
                </div>
                <ArrowRight size={14} className="text-gray-300" />
                <div className="flex items-center gap-2">
                  <img
                    src={s.toUser?.avatar || `https://ui-avatars.com/api/?name=${s.toUser?.name}&background=6366f1&color=fff`}
                    className="w-7 h-7 rounded-full"
                    alt={s.toUser?.name}
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{s.toUser?.name}</span>
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="font-bold text-emerald-500">${s.amount.toFixed(2)}</p>
                <p className="text-xs text-gray-400 flex items-center gap-1 justify-end">
                  <Clock size={10} />
                  {format(new Date(s.createdAt), 'MMM d, yyyy')}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
