const Settlement = require('../models/Settlement');
const Group = require('../models/Group');
const Expense = require('../models/Expense');
const Message = require('../models/Message');
const { calculateGroupBalances } = require('../utils/balanceCalculator');

// @desc    Create settlement
// @route   POST /api/settlements
// @access  Private
exports.createSettlement = async (req, res, next) => {
  try {
    const { toUser, amount, groupId, paymentMethod, notes } = req.body;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    const isMember = group.members.some((m) => m.user.toString() === req.user.id);
    if (!isMember) return res.status(403).json({ success: false, message: 'Not a group member' });

    const settlement = await Settlement.create({
      fromUser: req.user.id,
      toUser,
      amount: Number(amount),
      groupId,
      paymentMethod: paymentMethod || 'other',
      notes,
    });

    const populated = await settlement
      .populate('fromUser', 'name email avatar')
      .populate('toUser', 'name email avatar');

    // Notify group via chat
    const io = req.app.get('io');
    const systemMsg = await Message.create({
      groupId,
      sender: req.user.id,
      message: `${req.user.name} settled $${amount} with ${populated.toUser.name}`,
      type: 'settlement',
      metadata: { settlementId: settlement._id },
    });

    const populatedMsg = await systemMsg.populate('sender', 'name avatar');
    io.to(`group:${groupId}`).emit('message:new', populatedMsg);
    io.to(`group:${groupId}`).emit('settlement:new', populated);
    io.to(`user:${toUser}`).emit('settlement:received', populated);

    res.status(201).json({ success: true, settlement: populated });
  } catch (err) {
    next(err);
  }
};

// @desc    Get settlements for a group
// @route   GET /api/settlements/group/:groupId
// @access  Private
exports.getGroupSettlements = async (req, res, next) => {
  try {
    const settlements = await Settlement.find({ groupId: req.params.groupId })
      .populate('fromUser', 'name email avatar')
      .populate('toUser', 'name email avatar')
      .sort({ createdAt: -1 });

    res.json({ success: true, settlements });
  } catch (err) {
    next(err);
  }
};

// @desc    Get suggested settlements for a group
// @route   GET /api/settlements/group/:groupId/suggestions
// @access  Private
exports.getSettlementSuggestions = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const group = await Group.findById(groupId).populate('members.user', 'name email avatar');
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    const expenses = await Expense.find({ groupId }).populate('paidBy splitData.user');
    const settlements = await Settlement.find({ groupId });

    const { transactions } = calculateGroupBalances(expenses, settlements, group.members);

    // Enrich with user details
    const memberMap = {};
    group.members.forEach(({ user }) => {
      memberMap[user._id.toString()] = user;
    });

    const suggestions = transactions.map((t) => ({
      from: memberMap[t.from],
      to: memberMap[t.to],
      amount: t.amount,
    }));

    res.json({ success: true, suggestions });
  } catch (err) {
    next(err);
  }
};

// @desc    Get user's settlement history
// @route   GET /api/settlements/my
// @access  Private
exports.getMySettlements = async (req, res, next) => {
  try {
    const settlements = await Settlement.find({
      $or: [{ fromUser: req.user.id }, { toUser: req.user.id }],
    })
      .populate('fromUser', 'name email avatar')
      .populate('toUser', 'name email avatar')
      .populate('groupId', 'name')
      .sort({ createdAt: -1 });

    res.json({ success: true, settlements });
  } catch (err) {
    next(err);
  }
};
