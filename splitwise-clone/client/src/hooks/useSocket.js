import { useEffect } from 'react';
import { getSocket, initSocket } from '../services/socket';
import { useAuthStore } from '../store/authStore';
import { useAppStore } from '../store/appStore';
import toast from 'react-hot-toast';

export const useSocket = () => {
  const { token, isAuthenticated } = useAuthStore();
  const { addMessage, setUserOnline, setUserOffline, setTyping, clearTyping, addExpense, addNotification } = useAppStore();

  useEffect(() => {
    if (!isAuthenticated || !token) return;

    const socket = initSocket(token);

    socket.on('user:online', ({ userId }) => setUserOnline(userId));
    socket.on('user:offline', ({ userId }) => setUserOffline(userId));

    socket.on('message:new', (message) => {
      addMessage(message.groupId, message);
    });

    socket.on('typing:start', ({ userId, userName, groupId }) => {
      setTyping(groupId, userId, userName);
    });

    socket.on('typing:stop', ({ userId, groupId }) => {
      clearTyping(groupId, userId);
    });

    socket.on('expense:new', (expense) => {
      addExpense(expense);
      addNotification({ type: 'expense', message: `New expense: ${expense.description}` });
    });

    socket.on('settlement:received', (settlement) => {
      toast.success(`${settlement.fromUser?.name} settled $${settlement.amount} with you!`);
      addNotification({ type: 'settlement', message: `Settlement received: $${settlement.amount}` });
    });

    socket.on('friend:request', ({ from }) => {
      toast(`${from.name} sent you a friend request`, { icon: '👋' });
      addNotification({ type: 'friend', message: `Friend request from ${from.name}` });
    });

    socket.on('group:new', (group) => {
      toast(`You've been added to ${group.name}`, { icon: '👥' });
    });

    return () => {
      socket.off('user:online');
      socket.off('user:offline');
      socket.off('message:new');
      socket.off('typing:start');
      socket.off('typing:stop');
      socket.off('expense:new');
      socket.off('settlement:received');
      socket.off('friend:request');
      socket.off('group:new');
    };
  }, [isAuthenticated, token]);

  return getSocket();
};
