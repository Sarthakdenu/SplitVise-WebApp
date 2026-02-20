import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '../../store/authStore';
import { useAppStore } from '../../store/appStore';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { X, DollarSign, Loader2 } from 'lucide-react';

const CATEGORIES = ['food', 'transport', 'accommodation', 'entertainment', 'utilities', 'shopping', 'health', 'other'];
const SPLIT_TYPES = ['equal', 'unequal', 'percentage'];

const CATEGORY_ICONS = {
  food: '🍔', transport: '🚗', accommodation: '🏨',
  entertainment: '🎬', utilities: '⚡', shopping: '🛍️', health: '❤️', other: '📦'
};

export default function AddExpenseModal({ open, onClose, groupId, members }) {
  const { user } = useAuthStore();
  const { addExpense } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [splitType, setSplitType] = useState('equal');
  const [customSplits, setCustomSplits] = useState({});

  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm({
    defaultValues: {
      description: '',
      amount: '',
      paidBy: user?._id,
      category: 'other',
      date: new Date().toISOString().slice(0, 10),
    }
  });

  const amount = watch('amount');

  const initCustomSplits = () => {
    const splits = {};
    const share = parseFloat((parseFloat(amount || 0) / members.length).toFixed(2));
    members.forEach(({ user: m }, i) => {
      splits[m._id] = splitType === 'percentage' ? (100 / members.length).toFixed(1) : share;
    });
    return splits;
  };

  const onSubmit = async (formData) => {
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      return toast.error('Amount must be positive');
    }

    setLoading(true);
    try {
      let splitData = [];

      if (splitType === 'equal') {
        splitData = members.map(({ user: m }) => ({ user: m._id }));
      } else if (splitType === 'percentage') {
        const total = Object.values(customSplits).reduce((a, b) => a + parseFloat(b || 0), 0);
        if (Math.abs(total - 100) > 0.1) return toast.error('Percentages must add up to 100%');
        splitData = members.map(({ user: m }) => ({
          user: m._id,
          percentage: parseFloat(customSplits[m._id] || 0),
        }));
      } else {
        const total = Object.values(customSplits).reduce((a, b) => a + parseFloat(b || 0), 0);
        if (Math.abs(total - parseFloat(formData.amount)) > 0.01) {
          return toast.error(`Split amounts must add up to $${parseFloat(formData.amount).toFixed(2)}`);
        }
        splitData = members.map(({ user: m }) => ({
          user: m._id,
          amount: parseFloat(customSplits[m._id] || 0),
        }));
      }

      const payload = {
        ...formData,
        groupId,
        splitType,
        splitData,
        amount: parseFloat(formData.amount),
      };

      const { data } = await api.post('/expenses', payload);
      addExpense(data.expense);
      toast.success('Expense added!');
      reset();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add expense');
    } finally {
      setLoading(false);
    }
  };

  const handleSplitTypeChange = (type) => {
    setSplitType(type);
    if (type !== 'equal') {
      setCustomSplits(initCustomSplits());
    }
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          onClick={onClose}
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          className="relative bg-white dark:bg-[#1a1a2e] rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto"
        >
          <div className="sticky top-0 bg-white dark:bg-[#1a1a2e] p-6 pb-4 border-b border-gray-100 dark:border-[#2a2a40] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary-50 dark:bg-primary-500/10 rounded-xl flex items-center justify-center">
                <DollarSign size={18} className="text-primary-500" />
              </div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Add Expense</h2>
            </div>
            <button onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-[#2a2a40] text-gray-400 transition-colors">
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-5">
            {/* Description */}
            <div>
              <label className="label">Description</label>
              <input
                className="input"
                placeholder="What was this for?"
                {...register('description', { required: 'Description is required' })}
              />
              {errors.description && <p className="text-xs text-rose-500 mt-1">{errors.description.message}</p>}
            </div>

            {/* Amount */}
            <div>
              <label className="label">Amount</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">$</span>
                <input
                  className="input pl-8"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  {...register('amount', { required: 'Amount is required', min: { value: 0.01, message: 'Must be positive' } })}
                />
              </div>
              {errors.amount && <p className="text-xs text-rose-500 mt-1">{errors.amount.message}</p>}
            </div>

            {/* Category & Paid By */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Category</label>
                <select className="input" {...register('category')}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{CATEGORY_ICONS[c]} {c.charAt(0).toUpperCase() + c.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Paid by</label>
                <select className="input" {...register('paidBy')}>
                  {members.map(({ user: m }) => (
                    <option key={m._id} value={m._id}>{m.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Date */}
            <div>
              <label className="label">Date</label>
              <input className="input" type="date" {...register('date')} />
            </div>

            {/* Split Type */}
            <div>
              <label className="label">Split Method</label>
              <div className="flex gap-2">
                {SPLIT_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleSplitTypeChange(type)}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition-all
                      ${splitType === type
                        ? 'bg-primary-500 text-white'
                        : 'bg-gray-100 dark:bg-[#2a2a40] text-gray-600 dark:text-gray-300'
                      }`}
                  >
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Splits */}
            {splitType !== 'equal' && (
              <div className="space-y-3 p-4 bg-gray-50 dark:bg-[#111120] rounded-xl">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  {splitType === 'percentage' ? 'Percentages' : 'Amounts'} per person
                </p>
                {members.map(({ user: m }) => (
                  <div key={m._id} className="flex items-center gap-3">
                    <img
                      src={m.avatar || `https://ui-avatars.com/api/?name=${m.name}&background=6366f1&color=fff`}
                      className="w-7 h-7 rounded-full"
                      alt={m.name}
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300 flex-1">{m.name}</span>
                    <div className="relative w-28">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">
                        {splitType === 'percentage' ? '%' : '$'}
                      </span>
                      <input
                        type="number"
                        step="0.01"
                        className="input py-2 pl-7 text-sm"
                        value={customSplits[m._id] || ''}
                        onChange={(e) => setCustomSplits((prev) => ({ ...prev, [m._id]: e.target.value }))}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Notes */}
            <div>
              <label className="label">Notes <span className="text-gray-400 font-normal">(optional)</span></label>
              <textarea
                className="input resize-none"
                rows={2}
                placeholder="Any additional notes..."
                {...register('notes')}
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
              {loading ? <Loader2 size={16} className="animate-spin" /> : <DollarSign size={16} />}
              {loading ? 'Adding...' : 'Add Expense'}
            </button>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
