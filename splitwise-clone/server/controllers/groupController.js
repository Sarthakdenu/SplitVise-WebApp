const Group = require('../models/Group');
const User = require('../models/User');
const Expense = require('../models/Expense');
const { calculateGroupBalances, getMonthlyBreakdown, getCategoryBreakdown } = require('../utils/balanceCalculator');

// @desc    Create group
// @route   POST /api/groups
// @access  Private
exports.createGroup = async (req, res, next) => {
  try {
    const { name, description, category, memberIds, simplifyDebts } = req.body;

    // Validate members exist
    const validMembers = await User.find({ _id: { $in: memberIds || [] } });
    const memberSet = new Set([req.user.id, ...validMembers.map((m) => m._id.toString())]);

    const members = Array.from(memberSet).map((userId) => ({
      user: userId,
      role: userId === req.user.id ? 'admin' : 'member',
    }));

    const group = await Group.create({
      name,
      description,
      category: category || 'other',
      createdBy: req.user.id,
      members,
      simplifyDebts: simplifyDebts !== false,
    });

    // Add group to all members' profiles
    await User.updateMany(
      { _id: { $in: Array.from(memberSet) } },
      { $addToSet: { groups: group._id } }
    );

    const populated = await group.populate('members.user', 'name email avatar');

    const io = req.app.get('io');
    members.forEach(({ user: userId }) => {
      io.to(`user:${userId}`).emit('group:new', populated);
    });

    res.status(201).json({ success: true, group: populated });
  } catch (err) {
    next(err);
  }
};

// @desc    Get user's groups
// @route   GET /api/groups
// @access  Private
exports.getMyGroups = async (req, res, next) => {
  try {
    const groups = await Group.find({
      'members.user': req.user.id,
      isActive: true,
    })
      .populate('members.user', 'name email avatar')
      .populate('createdBy', 'name')
      .sort({ updatedAt: -1 });

    res.json({ success: true, groups });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single group
// @route   GET /api/groups/:id
// @access  Private
exports.getGroup = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate('members.user', 'name email avatar')
      .populate('createdBy', 'name email');

    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    const isMember = group.members.some((m) => m.user._id.toString() === req.user.id);
    if (!isMember) {
      return res.status(403).json({ success: false, message: 'Not a group member' });
    }

    res.json({ success: true, group });
  } catch (err) {
    next(err);
  }
};

// @desc    Update group
// @route   PUT /api/groups/:id
// @access  Private (admin)
exports.updateGroup = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    const member = group.members.find((m) => m.user.toString() === req.user.id);
    if (!member || member.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only admins can update group' });
    }

    const { name, description, category, simplifyDebts } = req.body;
    const updated = await Group.findByIdAndUpdate(
      req.params.id,
      { name, description, category, simplifyDebts },
      { new: true, runValidators: true }
    ).populate('members.user', 'name email avatar');

    const io = req.app.get('io');
    io.to(`group:${req.params.id}`).emit('group:updated', updated);

    res.json({ success: true, group: updated });
  } catch (err) {
    next(err);
  }
};

// @desc    Add members to group
// @route   POST /api/groups/:id/members
// @access  Private (admin)
exports.addMembers = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    const member = group.members.find((m) => m.user.toString() === req.user.id);
    if (!member || member.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only admins can add members' });
    }

    const { memberIds } = req.body;
    const newMembers = memberIds.filter(
      (id) => !group.members.some((m) => m.user.toString() === id)
    );

    const additions = newMembers.map((id) => ({ user: id, role: 'member' }));
    group.members.push(...additions);
    await group.save();

    await User.updateMany(
      { _id: { $in: newMembers } },
      { $addToSet: { groups: group._id } }
    );

    const updated = await group.populate('members.user', 'name email avatar');

    const io = req.app.get('io');
    io.to(`group:${req.params.id}`).emit('group:membersAdded', updated);
    newMembers.forEach((id) => {
      io.to(`user:${id}`).emit('group:new', updated);
    });

    res.json({ success: true, group: updated });
  } catch (err) {
    next(err);
  }
};

// @desc    Remove member from group
// @route   DELETE /api/groups/:id/members/:userId
// @access  Private (admin)
exports.removeMember = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    const requester = group.members.find((m) => m.user.toString() === req.user.id);
    if (!requester || requester.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only admins can remove members' });
    }

    const targetId = req.params.userId;
    if (targetId === group.createdBy.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot remove group creator' });
    }

    group.members = group.members.filter((m) => m.user.toString() !== targetId);
    await group.save();

    await User.findByIdAndUpdate(targetId, { $pull: { groups: group._id } });

    const io = req.app.get('io');
    io.to(`group:${req.params.id}`).emit('group:memberRemoved', { groupId: req.params.id, userId: targetId });

    res.json({ success: true, message: 'Member removed' });
  } catch (err) {
    next(err);
  }
};

// @desc    Leave group
// @route   POST /api/groups/:id/leave
// @access  Private
exports.leaveGroup = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    if (group.createdBy.toString() === req.user.id) {
      return res.status(400).json({ success: false, message: 'Creator cannot leave. Transfer ownership or delete group.' });
    }

    group.members = group.members.filter((m) => m.user.toString() !== req.user.id);
    await group.save();
    await User.findByIdAndUpdate(req.user.id, { $pull: { groups: group._id } });

    res.json({ success: true, message: 'Left group successfully' });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete group
// @route   DELETE /api/groups/:id
// @access  Private (admin only)
exports.deleteGroup = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    if (group.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Only creator can delete group' });
    }

    const memberIds = group.members.map((m) => m.user);
    await User.updateMany({ _id: { $in: memberIds } }, { $pull: { groups: group._id } });

    await Expense.deleteMany({ groupId: group._id });
    await group.deleteOne();

    const io = req.app.get('io');
    io.to(`group:${req.params.id}`).emit('group:deleted', { groupId: req.params.id });

    res.json({ success: true, message: 'Group deleted' });
  } catch (err) {
    next(err);
  }
};

// @desc    Get group analytics
// @route   GET /api/groups/:id/analytics
// @access  Private
exports.getGroupAnalytics = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    const expenses = await Expense.find({ groupId: req.params.id });
    const monthly = getMonthlyBreakdown(expenses);
    const categories = getCategoryBreakdown(expenses);

    res.json({
      success: true,
      analytics: {
        totalExpense: group.totalExpense,
        expenseCount: expenses.length,
        monthlyBreakdown: monthly,
        categoryBreakdown: categories,
        avgExpense: expenses.length ? group.totalExpense / expenses.length : 0,
      },
    });
  } catch (err) {
    next(err);
  }
};
