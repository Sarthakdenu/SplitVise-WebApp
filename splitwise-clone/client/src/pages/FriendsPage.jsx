import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../services/api';
import toast from 'react-hot-toast';
import { Users, UserPlus, Check, X, Search, Loader2 } from 'lucide-react';

export default function FriendsPage() {
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [tab, setTab] = useState('friends');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [friendsRes, reqRes] = await Promise.all([
          api.get('/friends'),
          api.get('/friends/requests'),
        ]);
        setFriends(friendsRes.data.friends);
        setRequests(reqRes.data.requests);
      } catch {}
      setLoading(false);
    };
    fetchData();
  }, []);

  const handleSearch = async (q) => {
    setSearchQuery(q);
    if (q.length < 2) return setSearchResults([]);
    setSearching(true);
    try {
      const { data } = await api.get(`/users/search?q=${q}`);
      setSearchResults(data.users);
    } catch {}
    setSearching(false);
  };

  const sendRequest = async (userId) => {
    try {
      await api.post(`/friends/request/${userId}`);
      toast.success('Friend request sent!');
      setSearchResults((prev) => prev.filter((u) => u._id !== userId));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send request');
    }
  };

  const acceptRequest = async (userId) => {
    try {
      await api.put(`/friends/accept/${userId}`);
      const accepted = requests.find((r) => r.from._id === userId);
      if (accepted) {
        setFriends((prev) => [...prev, accepted.from]);
        setRequests((prev) => prev.filter((r) => r.from._id !== userId));
      }
      toast.success('Friend request accepted!');
    } catch {
      toast.error('Failed to accept request');
    }
  };

  const rejectRequest = async (userId) => {
    try {
      await api.put(`/friends/reject/${userId}`);
      setRequests((prev) => prev.filter((r) => r.from._id !== userId));
    } catch {}
  };

  const removeFriend = async (userId) => {
    if (!confirm('Remove this friend?')) return;
    try {
      await api.delete(`/friends/${userId}`);
      setFriends((prev) => prev.filter((f) => f._id !== userId));
      toast.success('Friend removed');
    } catch {}
  };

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
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Friends</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Manage your connections</p>
      </div>

      {/* Search */}
      <div className="card p-4">
        <div className="relative">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input pl-10"
            placeholder="Search people by name or email..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>

        {searchResults.length > 0 && (
          <div className="mt-3 space-y-2">
            {searchResults.map((u) => (
              <div key={u._id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-[#111120] rounded-xl">
                <img
                  src={u.avatar || `https://ui-avatars.com/api/?name=${u.name}&background=6366f1&color=fff`}
                  className="w-10 h-10 rounded-full"
                  alt={u.name}
                />
                <div className="flex-1">
                  <p className="font-medium text-gray-800 dark:text-gray-200">{u.name}</p>
                  <p className="text-sm text-gray-400">{u.email}</p>
                </div>
                <button
                  onClick={() => sendRequest(u._id)}
                  className="btn-primary py-2 px-3 text-sm flex items-center gap-1.5"
                >
                  <UserPlus size={14} />
                  Add
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-[#1e1e35] p-1 rounded-2xl">
        <button
          onClick={() => setTab('friends')}
          className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all
            ${tab === 'friends' ? 'bg-white dark:bg-[#1a1a2e] text-gray-900 dark:text-white shadow-sm' : 'text-gray-500'}`}
        >
          Friends ({friends.length})
        </button>
        <button
          onClick={() => setTab('requests')}
          className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all relative
            ${tab === 'requests' ? 'bg-white dark:bg-[#1a1a2e] text-gray-900 dark:text-white shadow-sm' : 'text-gray-500'}`}
        >
          Requests
          {requests.length > 0 && (
            <span className="absolute top-1.5 right-4 w-4 h-4 bg-rose-500 text-white rounded-full text-[10px] flex items-center justify-center">
              {requests.length}
            </span>
          )}
        </button>
      </div>

      {/* Content */}
      <div className="space-y-3">
        {tab === 'friends' && (
          <>
            {friends.length === 0 && (
              <div className="card p-12 text-center">
                <Users size={32} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500">No friends yet. Search for people above!</p>
              </div>
            )}
            {friends.map((friend) => (
              <motion.div
                key={friend._id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="card p-4 flex items-center gap-3"
              >
                <img
                  src={friend.avatar || `https://ui-avatars.com/api/?name=${friend.name}&background=6366f1&color=fff`}
                  className="w-11 h-11 rounded-full"
                  alt={friend.name}
                />
                <div className="flex-1">
                  <p className="font-semibold text-gray-800 dark:text-gray-200">{friend.name}</p>
                  <p className="text-sm text-gray-400">{friend.email}</p>
                </div>
                <button
                  onClick={() => removeFriend(friend._id)}
                  className="p-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-500/10 text-gray-300 hover:text-rose-500 transition-colors"
                >
                  <X size={16} />
                </button>
              </motion.div>
            ))}
          </>
        )}

        {tab === 'requests' && (
          <>
            {requests.length === 0 && (
              <div className="card p-12 text-center">
                <Users size={32} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500">No pending requests</p>
              </div>
            )}
            {requests.map((req) => (
              <motion.div
                key={req.from._id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="card p-4 flex items-center gap-3"
              >
                <img
                  src={req.from.avatar || `https://ui-avatars.com/api/?name=${req.from.name}&background=6366f1&color=fff`}
                  className="w-11 h-11 rounded-full"
                  alt={req.from.name}
                />
                <div className="flex-1">
                  <p className="font-semibold text-gray-800 dark:text-gray-200">{req.from.name}</p>
                  <p className="text-sm text-gray-400">wants to be friends</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => acceptRequest(req.from._id)} className="btn-primary py-2 px-3 text-sm flex items-center gap-1.5">
                    <Check size={14} /> Accept
                  </button>
                  <button onClick={() => rejectRequest(req.from._id)} className="btn-secondary py-2 px-3 text-sm">
                    <X size={14} />
                  </button>
                </div>
              </motion.div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
