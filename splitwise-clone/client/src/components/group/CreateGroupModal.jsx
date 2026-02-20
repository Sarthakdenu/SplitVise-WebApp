import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '../../store/authStore';
import { useAppStore } from '../../store/appStore';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { X, Users, Search, Check, Loader2 } from 'lucide-react';

const CATEGORIES = [
  { id: 'trip', label: 'Trip', icon: '✈️' },
  { id: 'home', label: 'Home', icon: '🏠' },
  { id: 'couple', label: 'Couple', icon: '💑' },
  { id: 'friends', label: 'Friends', icon: '👥' },
  { id: 'office', label: 'Office', icon: '🏢' },
  { id: 'other', label: 'Other', icon: '📦' },
];

export default function CreateGroupModal({ open, onClose }) {
  const { user } = useAuthStore();
  const { addGroup } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('other');
  const [memberSearch, setMemberSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [searching, setSearching] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const handleSearch = async (q) => {
    setMemberSearch(q);
    if (q.length < 2) return setSearchResults([]);
    setSearching(true);
    try {
      const { data } = await api.get(`/users/search?q=${q}`);
      setSearchResults(data.users.filter((u) => u._id !== user._id));
    } catch {}
    setSearching(false);
  };

  const toggleMember = (member) => {
    setSelectedMembers((prev) =>
      prev.find((m) => m._id === member._id)
        ? prev.filter((m) => m._id !== member._id)
        : [...prev, member]
    );
  };

  const onSubmit = async (formData) => {
    setLoading(true);
    try {
      const { data } = await api.post('/groups', {
        ...formData,
        category: selectedCategory,
        memberIds: selectedMembers.map((m) => m._id),
      });
      addGroup(data.group);
      toast.success(`Group "${data.group.name}" created!`);
      reset();
      setSelectedMembers([]);
      setSelectedCategory('other');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create group');
    }
    setLoading(false);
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
                <Users size={18} className="text-primary-500" />
              </div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Create Group</h2>
            </div>
            <button onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-[#2a2a40] text-gray-400">
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-5">
            <div>
              <label className="label">Group Name</label>
              <input
                className="input"
                placeholder="e.g., Goa Trip 2024"
                {...register('name', { required: 'Group name is required' })}
              />
              {errors.name && <p className="text-xs text-rose-500 mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label className="label">Description <span className="text-gray-400 font-normal">(optional)</span></label>
              <input className="input" placeholder="What's this group for?" {...register('description')} />
            </div>

            <div>
              <label className="label">Category</label>
              <div className="grid grid-cols-3 gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all
                      ${selectedCategory === cat.id
                        ? 'border-primary-400 bg-primary-50 dark:bg-primary-500/10'
                        : 'border-gray-200 dark:border-[#2a2a40] hover:border-primary-200'
                      }`}
                  >
                    <span className="text-2xl">{cat.icon}</span>
                    <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{cat.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Member Search */}
            <div>
              <label className="label">Add Members</label>
              <div className="relative">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  className="input pl-10"
                  placeholder="Search by name or email..."
                  value={memberSearch}
                  onChange={(e) => handleSearch(e.target.value)}
                />
              </div>

              {/* Search Results */}
              {searchResults.length > 0 && (
                <div className="mt-2 bg-white dark:bg-[#111120] border border-gray-200 dark:border-[#2a2a40] rounded-xl overflow-hidden">
                  {searchResults.map((m) => {
                    const isSelected = selectedMembers.find((s) => s._id === m._id);
                    return (
                      <button
                        key={m._id}
                        type="button"
                        onClick={() => toggleMember(m)}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-[#1e1e35] transition-colors"
                      >
                        <img src={m.avatar || `https://ui-avatars.com/api/?name=${m.name}&background=6366f1&color=fff`} className="w-8 h-8 rounded-full" alt={m.name} />
                        <div className="flex-1 text-left">
                          <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{m.name}</p>
                          <p className="text-xs text-gray-400">{m.email}</p>
                        </div>
                        {isSelected && <Check size={16} className="text-primary-500" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Selected Members */}
              {selectedMembers.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedMembers.map((m) => (
                    <div key={m._id} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 dark:bg-primary-500/10 rounded-full">
                      <span className="text-xs font-medium text-primary-600 dark:text-primary-400">{m.name}</span>
                      <button
                        type="button"
                        onClick={() => toggleMember(m)}
                        className="text-primary-400 hover:text-primary-600"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Users size={16} />}
              {loading ? 'Creating...' : 'Create Group'}
            </button>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
