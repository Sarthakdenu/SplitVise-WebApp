import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { useAuthStore } from '../../store/authStore';
import { useAppStore } from '../../store/appStore';
import { getSocket, sendTypingStart, sendTypingStop } from '../../services/socket';
import api from '../../services/api';
import { Send, Loader2 } from 'lucide-react';

let typingTimer;

export default function GroupChat({ groupId, members }) {
  const { user } = useAuthStore();
  const { messages, setMessages, onlineUsers, typingUsers } = useAppStore();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const groupMessages = messages[groupId] || [];
  const typingInGroup = typingUsers[groupId] || {};
  const typingNames = Object.values(typingInGroup).filter((n) => n);

  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const { data } = await api.get(`/messages/group/${groupId}`);
        setMessages(groupId, data.messages);
      } catch {}
      setLoading(false);
    };
    fetchMessages();
  }, [groupId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [groupMessages.length]);

  const handleInputChange = (e) => {
    setInput(e.target.value);
    sendTypingStart(groupId);
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => sendTypingStop(groupId), 1500);
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || sending) return;

    setSending(true);
    sendTypingStop(groupId);
    try {
      await api.post('/messages', { groupId, message: input.trim() });
      setInput('');
    } catch {}
    setSending(false);
    inputRef.current?.focus();
  };

  const memberMap = {};
  members?.forEach(({ user: m }) => { memberMap[m._id] = m; });

  // Group consecutive messages from same sender
  const groupedMessages = groupMessages.reduce((acc, msg, i) => {
    const prev = groupMessages[i - 1];
    const isConsecutive = prev?.sender?._id === msg.sender?._id &&
      new Date(msg.createdAt) - new Date(prev.createdAt) < 5 * 60 * 1000;
    acc.push({ ...msg, isConsecutive, isOwn: msg.sender?._id === user?._id });
    return acc;
  }, []);

  if (loading) {
    return (
      <div className="card flex items-center justify-center h-64">
        <Loader2 size={24} className="animate-spin text-primary-500" />
      </div>
    );
  }

  return (
    <div className="card flex flex-col h-[560px]">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-1">
        {groupedMessages.length === 0 && (
          <div className="text-center text-sm text-gray-400 py-12">
            No messages yet. Say hello! 👋
          </div>
        )}

        {groupedMessages.map((msg) => {
          if (msg.type === 'system' || msg.type === 'expense' || msg.type === 'settlement') {
            return (
              <div key={msg._id} className="flex justify-center my-3">
                <div className="px-3 py-1.5 bg-gray-100 dark:bg-[#2a2a40] rounded-full text-xs text-gray-400">
                  {msg.message}
                </div>
              </div>
            );
          }

          return (
            <div
              key={msg._id}
              className={`flex items-end gap-2 ${msg.isOwn ? 'flex-row-reverse' : ''} ${msg.isConsecutive ? 'mt-0.5' : 'mt-4'}`}
            >
              {!msg.isOwn && !msg.isConsecutive && (
                <img
                  src={msg.sender?.avatar || `https://ui-avatars.com/api/?name=${msg.sender?.name}&background=6366f1&color=fff`}
                  alt={msg.sender?.name}
                  className="w-7 h-7 rounded-full flex-shrink-0"
                />
              )}
              {!msg.isOwn && msg.isConsecutive && <div className="w-7" />}

              <div className={`max-w-[70%] ${msg.isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
                {!msg.isOwn && !msg.isConsecutive && (
                  <p className="text-xs text-gray-400 mb-1 ml-1">{msg.sender?.name}</p>
                )}
                <div className={`px-4 py-2.5 text-sm leading-relaxed ${msg.isOwn ? 'chat-bubble-sent' : 'chat-bubble-received'}`}>
                  {msg.message}
                </div>
                {!msg.isConsecutive && (
                  <p className="text-[10px] text-gray-300 dark:text-gray-500 mt-1 mx-1">
                    {format(new Date(msg.createdAt), 'HH:mm')}
                  </p>
                )}
              </div>
            </div>
          );
        })}

        {/* Typing indicator */}
        <AnimatePresence>
          {typingNames.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="flex items-center gap-2 mt-3"
            >
              <div className="w-7 h-7 rounded-full bg-gray-200 dark:bg-[#2a2a40]" />
              <div className="px-4 py-2.5 bg-gray-100 dark:bg-[#2a2a40] rounded-2xl rounded-bl-sm">
                <div className="flex gap-1 items-center">
                  <div className="flex gap-0.5">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        className="w-1.5 h-1.5 bg-gray-400 rounded-full"
                        animate={{ y: [0, -4, 0] }}
                        transition={{ duration: 0.6, delay: i * 0.1, repeat: Infinity }}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <p className="text-xs text-gray-400">{typingNames.join(', ')} typing...</p>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-100 dark:border-[#2a2a40]">
        <form onSubmit={sendMessage} className="flex gap-2">
          <input
            ref={inputRef}
            value={input}
            onChange={handleInputChange}
            placeholder="Type a message..."
            className="input flex-1 py-2.5"
            maxLength={1000}
          />
          <button
            type="submit"
            disabled={!input.trim() || sending}
            className="btn-primary px-4 py-2.5 flex items-center gap-2"
          >
            {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          </button>
        </form>
      </div>
    </div>
  );
}
