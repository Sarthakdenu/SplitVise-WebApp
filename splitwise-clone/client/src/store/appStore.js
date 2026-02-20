import { create } from 'zustand';

export const useAppStore = create((set, get) => ({
  // Groups
  groups: [],
  currentGroup: null,
  setGroups: (groups) => set({ groups }),
  addGroup: (group) => set((state) => ({ groups: [group, ...state.groups] })),
  updateGroup: (updated) =>
    set((state) => ({
      groups: state.groups.map((g) => (g._id === updated._id ? updated : g)),
      currentGroup: state.currentGroup?._id === updated._id ? updated : state.currentGroup,
    })),
  removeGroup: (id) =>
    set((state) => ({
      groups: state.groups.filter((g) => g._id !== id),
      currentGroup: state.currentGroup?._id === id ? null : state.currentGroup,
    })),
  setCurrentGroup: (group) => set({ currentGroup: group }),

  // Expenses
  expenses: [],
  setExpenses: (expenses) => set({ expenses }),
  addExpense: (expense) => set((state) => ({ expenses: [expense, ...state.expenses] })),
  removeExpense: (id) => set((state) => ({ expenses: state.expenses.filter((e) => e._id !== id) })),

  // Messages (per group)
  messages: {},
  setMessages: (groupId, msgs) =>
    set((state) => ({ messages: { ...state.messages, [groupId]: msgs } })),
  addMessage: (groupId, msg) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [groupId]: [...(state.messages[groupId] || []), msg],
      },
    })),

  // Online users
  onlineUsers: new Set(),
  setUserOnline: (userId) =>
    set((state) => ({ onlineUsers: new Set([...state.onlineUsers, userId]) })),
  setUserOffline: (userId) =>
    set((state) => {
      const s = new Set(state.onlineUsers);
      s.delete(userId);
      return { onlineUsers: s };
    }),

  // Typing indicators
  typingUsers: {},
  setTyping: (groupId, userId, name) =>
    set((state) => ({
      typingUsers: {
        ...state.typingUsers,
        [groupId]: { ...state.typingUsers[groupId], [userId]: name },
      },
    })),
  clearTyping: (groupId, userId) =>
    set((state) => {
      const group = { ...state.typingUsers[groupId] };
      delete group[userId];
      return { typingUsers: { ...state.typingUsers, [groupId]: group } };
    }),

  // UI
  darkMode: false,
  toggleDarkMode: () => {
    set((state) => {
      const next = !state.darkMode;
      if (next) document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
      return { darkMode: next };
    });
  },
  initDarkMode: () => {
    const stored = localStorage.getItem('darkMode') === 'true';
    if (stored) document.documentElement.classList.add('dark');
    set({ darkMode: stored });
  },

  sidebarOpen: true,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

  // Notifications
  notifications: [],
  addNotification: (n) =>
    set((state) => ({ notifications: [{ ...n, id: Date.now() }, ...state.notifications].slice(0, 20) })),
  clearNotifications: () => set({ notifications: [] }),
}));
