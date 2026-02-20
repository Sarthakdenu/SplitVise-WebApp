/**
 * Seed script: node utils/seed.js
 * Creates sample users, groups, and expenses
 */
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Group = require('../models/Group');
const Expense = require('../models/Expense');

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ Connected to MongoDB');

  // Clear existing data
  await Promise.all([User.deleteMany(), Group.deleteMany(), Expense.deleteMany()]);
  console.log('🗑️  Cleared existing data');

  // Create users
  const password = await bcrypt.hash('password123', 12);
  const users = await User.insertMany([
    { name: 'Alice Johnson', email: 'alice@splitease.dev', password, isVerified: true, avatar: 'https://ui-avatars.com/api/?name=Alice+Johnson&background=6366f1&color=fff' },
    { name: 'Bob Smith', email: 'bob@splitease.dev', password, isVerified: true, avatar: 'https://ui-avatars.com/api/?name=Bob+Smith&background=ec4899&color=fff' },
    { name: 'Charlie Davis', email: 'charlie@splitease.dev', password, isVerified: true, avatar: 'https://ui-avatars.com/api/?name=Charlie+Davis&background=10b981&color=fff' },
    { name: 'Diana Lee', email: 'diana@splitease.dev', password, isVerified: true, avatar: 'https://ui-avatars.com/api/?name=Diana+Lee&background=f59e0b&color=fff' },
  ]);

  // Make them all friends
  for (const user of users) {
    user.friends = users.filter((u) => u._id.toString() !== user._id.toString()).map((u) => u._id);
    await user.save();
  }

  // Create groups
  const group1 = await Group.create({
    name: '🏖️ Goa Trip 2024',
    description: 'Beach vacation expenses',
    category: 'trip',
    createdBy: users[0]._id,
    members: users.map((u, i) => ({ user: u._id, role: i === 0 ? 'admin' : 'member' })),
    totalExpense: 0,
  });

  const group2 = await Group.create({
    name: '🏠 Apartment 4B',
    description: 'Monthly shared expenses',
    category: 'home',
    createdBy: users[1]._id,
    members: [users[0], users[1], users[2]].map((u, i) => ({ user: u._id, role: i === 0 ? 'admin' : 'member' })),
    totalExpense: 0,
  });

  // Update users' groups
  for (const user of users) {
    const userGroups = [];
    if (group1.members.some((m) => m.user.toString() === user._id.toString())) userGroups.push(group1._id);
    if (group2.members.some((m) => m.user.toString() === user._id.toString())) userGroups.push(group2._id);
    await User.findByIdAndUpdate(user._id, { groups: userGroups });
  }

  // Create expenses for group1
  const expenses = [
    { groupId: group1._id, paidBy: users[0]._id, amount: 8000, description: 'Hotel booking', category: 'accommodation', splitType: 'equal', date: new Date('2024-10-01') },
    { groupId: group1._id, paidBy: users[1]._id, amount: 3200, description: 'Flight tickets', category: 'transport', splitType: 'equal', date: new Date('2024-10-02') },
    { groupId: group1._id, paidBy: users[2]._id, amount: 1500, description: 'Beach party dinner', category: 'food', splitType: 'equal', date: new Date('2024-10-03') },
    { groupId: group2._id, paidBy: users[0]._id, amount: 4500, description: 'Monthly rent contribution', category: 'utilities', splitType: 'equal', date: new Date('2024-10-05') },
    { groupId: group2._id, paidBy: users[1]._id, amount: 800, description: 'Groceries', category: 'food', splitType: 'equal', date: new Date('2024-10-10') },
  ];

  for (const expData of expenses) {
    const group = await Group.findById(expData.groupId).populate('members.user');
    const memberIds = group.members.map((m) => m.user._id);
    const share = parseFloat((expData.amount / memberIds.length).toFixed(2));

    const splitData = memberIds.map((uid, idx) => ({
      user: uid,
      amount: idx === memberIds.length - 1 ? expData.amount - share * (memberIds.length - 1) : share,
    }));

    const expense = await Expense.create({ ...expData, splitData, createdBy: expData.paidBy });
    await Group.findByIdAndUpdate(expData.groupId, {
      $push: { expenses: expense._id },
      $inc: { totalExpense: expData.amount },
    });
  }

  console.log('🌱 Seed data created successfully!');
  console.log('\n📧 Test accounts:');
  console.log('   alice@splitease.dev / password123');
  console.log('   bob@splitease.dev / password123');
  console.log('   charlie@splitease.dev / password123');
  console.log('   diana@splitease.dev / password123');

  await mongoose.disconnect();
};

seed().catch(console.error);
