import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { useAuthStore } from '../../store/authStore';
import { useAppStore } from '../../store/appStore';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { Trash2, ChevronDown, DollarSign, Receipt } from 'lucide-react';

const CATEGORY_ICONS = {
  food: '🍔', transport: '🚗', accommodation: '🏨',
  entertainment: '🎬', utilities: '⚡', shopping: '🛍️', health: '❤️', other: '📦'
};

const CATEGORY_COLORS = {
  food: 'bg-violet-50 dark:bg-violet-500/10 text-violet-600',
  transport: 'bg-pink-50 dark:bg-pink-500/10 text-pink-600',
  accommodation: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600',
  entertainment: 'bg-amber-50 dark:bg-amber-500/10 text-amber-600',
  utilities: 'bg-blue-50 dark:bg-blue-500/10 text-blue-600',
  shopping: 'bg-purple-50 dark:bg-purple-500/10 text-purple-600',
  health: 'bg-rose-50 dark:bg-rose-500/10 text-rose-600',
  other: 'bg-gray-50 dark:bg-gray-500/10 text-gray-600',
};

function ExpenseCard({ expense, currentUserId, onDelete }) {
  const [expanded, setExpanded] = useState(false);

  const myShare = expense.splitData?.find((s) => s.user?._id === currentUserId);
  const isPayer = expense.paidBy?._id === currentUserId;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="card p-4 hover:shadow-md transition-shadow"
    >
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-lg ${CATEGORY_COLORS[expense.category]}`}>
          {CATEGORY_ICONS[expense.category] || '📦'}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-gray-900 dark:text-white text-sm">{expense.description}</p>
              <p className="text-xs text-gray-400 mt-0.5">
                Paid by <span className="font-medium text-gray-600 dark:text-gray-300">{expense.paidBy?.name}</span>
                {' · '}{format(new Date(expense.date), 'MMM d, yyyy')}
              </p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="font-bold text-gray-900 dark:text-white">${expense.amount.toFixed(2)}</p>
              {myShare && (
                <p className={`text-xs font-medium mt-0.5 ${isPayer ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {isPayer ? `You lent` : `You owe`} ${myShare.amount.toFixed(2)}
                </p>
              )}
            </div>
          </div>

          {/* Expand toggle */}
          <div className="flex items-center justify-between mt-3">
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              <ChevronDown size={12} className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
              {expense.splitData?.length} people
            </button>
            <div className="flex items-center gap-1">
              {expense.receiptImage && (
                <a href={expense.receiptImage} target="_blank" rel="noopener noreferrer"
                   className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-[#2a2a40] text-gray-400">
                  <Receipt size={13} />
                </a>
              )}
              {expense.createdBy?._id === currentUserId && (
                <button
                  onClick={() => onDelete(expense._id)}
                  className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/10 text-gray-300 hover:text-rose-500 transition-colors"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          </div>

          {/* Split details */}
          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="mt-3 pt-3 border-t border-gray-100 dark:border-[#2a2a40] space-y-2 overflow-hidden"
              >
                {expense.splitData?.map((split) => (
                  <div key={split.user?._id} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <img
                        src={split.user?.avatar || `https://ui-avatars.com/api/?name=${split.user?.name}&background=6366f1&color=fff`}
                        alt={split.user?.name}
                        className="w-5 h-5 rounded-full"
                      />
                      <span className="text-gray-600 dark:text-gray-400">{split.user?.name}</span>
                    </div>
                    <span className="font-medium text-gray-700 dark:text-gray-300">${split.amount?.toFixed(2)}</span>
                  </div>
                ))}
                {expense.notes && (
                  <p className="text-xs text-gray-400 italic pt-1">{expense.notes}</p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

export default function ExpenseList({ expenses, groupId, members }) {
  const { user } = useAuthStore();
  const { removeExpense } = useAppStore();

  const handleDelete = async (id) => {
    if (!confirm('Delete this expense?')) return;
    try {
      await api.delete(`/expenses/${id}`);
      removeExpense(id);
      toast.success('Expense deleted');
    } catch {
      toast.error('Failed to delete expense');
    }
  };

  if (!expenses?.length) {
    return (
      <div className="card p-12 text-center">
        <div className="w-14 h-14 bg-primary-50 dark:bg-primary-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <DollarSign size={24} className="text-primary-400" />
        </div>
        <h3 className="font-semibold text-gray-700 dark:text-gray-300">No expenses yet</h3>
        <p className="text-sm text-gray-400 mt-1">Add your first expense to get started</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {expenses.map((expense) => (
        <ExpenseCard
          key={expense._id}
          expense={expense}
          currentUserId={user?._id}
          onDelete={handleDelete}
        />
      ))}
    </div>
  );
}
