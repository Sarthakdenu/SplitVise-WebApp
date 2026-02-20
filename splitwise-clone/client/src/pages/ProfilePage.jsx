import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { useAuthStore } from '../store/authStore';
import api from '../services/api';
import toast from 'react-hot-toast';
import { Camera, Loader2 } from 'lucide-react';

export default function ProfilePage() {
  const { user, updateUser } = useAuthStore();
  const [tab, setTab] = useState('profile');
  const [loading, setLoading] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);

  const { register, handleSubmit } = useForm({ defaultValues: { name: user?.name } });
  const { register: registerPw, handleSubmit: handlePwSubmit, reset: resetPw } = useForm();

  const onProfileUpdate = async (data) => {
    setLoading(true);
    try {
      const { data: res } = await api.put('/users/profile', data);
      updateUser(res.user);
      toast.success('Profile updated!');
    } catch {
      toast.error('Update failed');
    }
    setLoading(false);
  };

  const onPasswordChange = async (data) => {
    if (data.newPassword !== data.confirmPassword) return toast.error('Passwords do not match');
    setPwLoading(true);
    try {
      await api.put('/users/change-password', { currentPassword: data.currentPassword, newPassword: data.newPassword });
      toast.success('Password changed!');
      resetPw();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
    setPwLoading(false);
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Profile</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Manage your account settings</p>
      </div>

      {/* Avatar */}
      <div className="card p-6 flex items-center gap-5">
        <div className="relative">
          <img
            src={user?.avatar || `https://ui-avatars.com/api/?name=${user?.name}&background=6366f1&color=fff&size=200`}
            alt={user?.name}
            className="w-20 h-20 rounded-2xl object-cover ring-4 ring-primary-100 dark:ring-primary-500/20"
          />
          <button className="absolute -bottom-2 -right-2 w-8 h-8 bg-primary-500 rounded-xl flex items-center justify-center text-white shadow-md">
            <Camera size={14} />
          </button>
        </div>
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">{user?.name}</h2>
          <p className="text-sm text-gray-400">{user?.email}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-[#1e1e35] p-1 rounded-2xl">
        {['profile', 'security'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all capitalize
              ${tab === t ? 'bg-white dark:bg-[#1a1a2e] text-gray-900 dark:text-white shadow-sm' : 'text-gray-500'}`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Personal Information</h3>
          <form onSubmit={handleSubmit(onProfileUpdate)} className="space-y-4">
            <div>
              <label className="label">Full Name</label>
              <input className="input" {...register('name')} />
            </div>
            <div>
              <label className="label">Currency</label>
              <select className="input" {...register('preferences.currency')}>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="INR">INR (₹)</option>
              </select>
            </div>
            <button type="submit" disabled={loading} className="btn-primary flex items-center gap-2">
              {loading && <Loader2 size={14} className="animate-spin" />}
              Save Changes
            </button>
          </form>
        </motion.div>
      )}

      {tab === 'security' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Change Password</h3>
          <form onSubmit={handlePwSubmit(onPasswordChange)} className="space-y-4">
            <div>
              <label className="label">Current Password</label>
              <input className="input" type="password" {...registerPw('currentPassword', { required: true })} />
            </div>
            <div>
              <label className="label">New Password</label>
              <input className="input" type="password" {...registerPw('newPassword', { required: true, minLength: 8 })} />
            </div>
            <div>
              <label className="label">Confirm New Password</label>
              <input className="input" type="password" {...registerPw('confirmPassword', { required: true })} />
            </div>
            <button type="submit" disabled={pwLoading} className="btn-primary flex items-center gap-2">
              {pwLoading && <Loader2 size={14} className="animate-spin" />}
              Update Password
            </button>
          </form>
        </motion.div>
      )}
    </div>
  );
}
