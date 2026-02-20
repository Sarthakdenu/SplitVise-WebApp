import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '../../store/authStore';
import { useAppStore } from '../../store/appStore';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { Settings, Trash2, LogOut, Loader2, UserMinus } from 'lucide-react';

export default function GroupSettings({ group }) {
  const { user } = useAuthStore();
  const { updateGroup, removeGroup } = useAppStore();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const isAdmin = group.members?.find((m) => m.user._id === user?._id)?.role === 'admin';
  const isCreator = group.createdBy?._id === user?._id || group.createdBy === user?._id;

  const { register, handleSubmit } = useForm({
    defaultValues: { name: group.name, description: group.description },
  });

  const onUpdate = async (formData) => {
    setLoading(true);
    try {
      const { data } = await api.put(`/groups/${group._id}`, formData);
      updateGroup(data.group);
      toast.success('Group updated!');
    } catch {
      toast.error('Failed to update group');
    }
    setLoading(false);
  };

  const handleLeave = async () => {
    if (!confirm('Are you sure you want to leave this group?')) return;
    try {
      await api.post(`/groups/${group._id}/leave`);
      removeGroup(group._id);
      toast.success('Left group');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to leave group');
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this group? This action cannot be undone and all expenses will be deleted.')) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/groups/${group._id}`);
      removeGroup(group._id);
      toast.success('Group deleted');
      navigate('/dashboard');
    } catch {
      toast.error('Failed to delete group');
    }
    setDeleteLoading(false);
  };

  const handleRemoveMember = async (memberId) => {
    if (!confirm('Remove this member?')) return;
    try {
      await api.delete(`/groups/${group._id}/members/${memberId}`);
      toast.success('Member removed');
    } catch {
      toast.error('Failed to remove member');
    }
  };

  return (
    <div className="space-y-5">
      {/* Edit Group (admin only) */}
      {isAdmin && (
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Settings size={18} className="text-gray-400" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Group Settings</h3>
          </div>

          <form onSubmit={handleSubmit(onUpdate)} className="space-y-4">
            <div>
              <label className="label">Group Name</label>
              <input className="input" {...register('name')} />
            </div>
            <div>
              <label className="label">Description</label>
              <input className="input" {...register('description')} />
            </div>
            <button type="submit" disabled={loading} className="btn-primary flex items-center gap-2">
              {loading && <Loader2 size={14} className="animate-spin" />}
              Save Changes
            </button>
          </form>
        </div>
      )}

      {/* Members */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
          Members ({group.members?.length})
        </h3>
        <div className="space-y-3">
          {group.members?.map(({ user: m, role }) => (
            <div key={m._id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 dark:hover:bg-[#1e1e35]">
              <img
                src={m.avatar || `https://ui-avatars.com/api/?name=${m.name}&background=6366f1&color=fff`}
                alt={m.name}
                className="w-9 h-9 rounded-full"
              />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{m.name}</p>
                <p className="text-xs text-gray-400">{m.email}</p>
              </div>
              <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                role === 'admin' 
                  ? 'bg-primary-50 dark:bg-primary-500/10 text-primary-600 dark:text-primary-400'
                  : 'bg-gray-100 dark:bg-[#2a2a40] text-gray-500'
              }`}>
                {role}
              </span>
              {isAdmin && m._id !== user?._id && !isCreator && (
                <button
                  onClick={() => handleRemoveMember(m._id)}
                  className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/10 text-gray-300 hover:text-rose-500 transition-colors"
                >
                  <UserMinus size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Danger Zone */}
      <div className="card p-6 border border-rose-200 dark:border-rose-500/20">
        <h3 className="font-semibold text-rose-600 mb-4">Danger Zone</h3>
        <div className="space-y-3">
          {!isCreator && (
            <button
              onClick={handleLeave}
              className="w-full flex items-center gap-2 px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-500/20
                         text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors text-sm font-medium"
            >
              <LogOut size={16} />
              Leave Group
            </button>
          )}
          {isCreator && (
            <button
              onClick={handleDelete}
              disabled={deleteLoading}
              className="w-full flex items-center gap-2 px-4 py-3 rounded-xl bg-rose-500 text-white
                         hover:bg-rose-600 transition-colors text-sm font-medium"
            >
              {deleteLoading ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
              Delete Group
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
