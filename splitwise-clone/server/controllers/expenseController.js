const Expense = require('../models/Expense');
const Group = require('../models/Group');
const Message = require('../models/Message');
const { calculateGroupBalances } = require('../utils/balanceCalculator');

// @desc    Get expenses for a group
// @route   GET /api/expenses/group/:groupId
// @access  Private
exports.getGroupExpenses = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const { page = 1, limit = 20, category, startDate, endDate } = req.query;

    const query = { groupId };
    if (category) query.category = category;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const total = await Expense.countDocuments(query);
    const expenses = await Expense.find(query)
      .populate('paidBy', 'name email avatar')
      .populate('splitData.user', 'name email avatar')
      .populate('createdBy', 'name')
      .sort({ date: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      success: true,
      expenses,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Add expense to group
// @route   POST /api/expenses
// @access  Private
// @desc    Add expense to group
// @route   POST /api/expenses
// @access  Private
exports.addExpense = async (req, res, next) => {
  try {
    const {
      groupId,
      paidBy,
      amount,
      description,
      category,
      splitType,
      splitData,
      date,
      notes,
    } = req.body;

    // Verify group exists
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Group not found",
      });
    }

    // Verify user is member
    const isMember = group.members.some(
      (m) => m.user.toString() === req.user.id
    );

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: "Not a group member",
      });
    }

    // Calculate split
    const calculatedSplit = calculateSplit(
      amount,
      splitType,
      splitData,
      group.members
    );

    const expenseData = {
      groupId,
      paidBy,
      amount: Number(amount),
      description,
      category: category || "other",
      splitType,
      splitData: calculatedSplit,
      date: date || Date.now(),
      notes,
      createdBy: req.user.id,
    };

    // Handle receipt upload
    if (req.file) {
      expenseData.receiptImage = `/uploads/receipts/${req.file.filename}`;
    }

    // Create expense
    const expense = await Expense.create(expenseData);

    // Update group totals
    await Group.findByIdAndUpdate(groupId, {
      $push: { expenses: expense._id },
      $inc: { totalExpense: Number(amount) },
    });

    // ✅ Correct populate (NO CHAINING)
    await expense.populate([
      { path: "paidBy", select: "name email avatar" },
      { path: "splitData.user", select: "name email avatar" },
      { path: "createdBy", select: "name" },
    ]);

    const populatedExpense = expense;

    // Send system message to group chat
    const io = req.app.get("io");

    const systemMessage = await Message.create({
      groupId,
      sender: req.user.id,
      message: `${req.user.name} added expense: ${description} ($${amount})`,
      type: "expense",
      metadata: { expenseId: expense._id },
    });

    await systemMessage.populate("sender", "name avatar");

    // Emit socket events
    io.to(`group:${groupId}`).emit("message:new", systemMessage);
    io.to(`group:${groupId}`).emit("expense:new", populatedExpense);

    res.status(201).json({
      success: true,
      expense: populatedExpense,
    });
  } catch (err) {
    console.error("❌ Error in addExpense:", err);
    next(err);
  }
};


// @desc    Get single expense
// @route   GET /api/expenses/:id
// @access  Private
exports.getExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id)
      .populate('paidBy', 'name email avatar')
      .populate('splitData.user', 'name email avatar');

    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }

    res.json({ success: true, expense });
  } catch (err) {
    next(err);
  }
};

// @desc    Update expense
// @route   PUT /api/expenses/:id
// @access  Private
exports.updateExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }

    // Only paidBy or group admin can edit
    if (expense.paidBy.toString() !== req.user.id && expense.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this expense' });
    }

    const { amount, description, category, splitType, splitData, date, notes } = req.body;

    if (amount && amount !== expense.amount) {
      // Update group total
      const diff = Number(amount) - expense.amount;
      await Group.findByIdAndUpdate(expense.groupId, { $inc: { totalExpense: diff } });
    }

    const group = await Group.findById(expense.groupId);
    const calculatedSplit = amount
      ? calculateSplit(amount || expense.amount, splitType || expense.splitType, splitData, group.members)
      : expense.splitData;

    const updated = await Expense.findByIdAndUpdate(
      req.params.id,
      { amount, description, category, splitType, splitData: calculatedSplit, date, notes },
      { new: true, runValidators: true }
    )
      .populate('paidBy', 'name email avatar')
      .populate('splitData.user', 'name email avatar');

    const io = req.app.get('io');
    io.to(`group:${expense.groupId}`).emit('expense:updated', updated);

    res.json({ success: true, expense: updated });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete expense
// @route   DELETE /api/expenses/:id
// @access  Private
exports.deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }

    if (expense.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await Group.findByIdAndUpdate(expense.groupId, {
      $pull: { expenses: expense._id },
      $inc: { totalExpense: -expense.amount },
    });

    await expense.deleteOne();

    const io = req.app.get('io');
    io.to(`group:${expense.groupId}`).emit('expense:deleted', { id: req.params.id });

    res.json({ success: true, message: 'Expense deleted' });
  } catch (err) {
    next(err);
  }
};

// @desc    Get group balance summary
// @route   GET /api/expenses/group/:groupId/balances
// @access  Private
exports.getGroupBalances = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const group = await Group.findById(groupId).populate('members.user', 'name email avatar');
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    const expenses = await Expense.find({ groupId }).populate('paidBy splitData.user');
    const settlements = await require('../models/Settlement').find({ groupId });

    const balances = calculateGroupBalances(expenses, settlements, group.members);

    res.json({ success: true, balances });
  } catch (err) {
    next(err);
  }
};

// @desc    Get user's overall balance
// @route   GET /api/expenses/my-balances
// @access  Private
exports.getMyBalances = async (req, res, next) => {
  try {
    const User = require('../models/User');
    const user = await User.findById(req.user.id).populate('groups');

    let totalOwed = 0;
    let totalOwe = 0;

    const groupBalances = [];

    for (const group of user.groups) {
      const expenses = await Expense.find({ groupId: group._id }).populate('paidBy splitData.user');
      const settlements = await require('../models/Settlement').find({ groupId: group._id });
      const groupMembers = await Group.findById(group._id).populate('members.user');

      const balances = calculateGroupBalances(expenses, settlements, groupMembers.members);
      const myBalance = balances.netBalances[req.user.id] || 0;

      if (myBalance > 0) totalOwed += myBalance;
      else totalOwe += Math.abs(myBalance);

      groupBalances.push({ group: { _id: group._id, name: group.name }, balance: myBalance });
    }

    res.json({
      success: true,
      totalOwed,
      totalOwe,
      netBalance: totalOwed - totalOwe,
      groupBalances,
    });
  } catch (err) {
    next(err);
  }
};

// Split calculation helper
function calculateSplit(amount, splitType, splitData, members) {
  const amt = Number(amount);

  if (splitType === 'equal') {
    const memberIds = members.map((m) => m.user.toString ? m.user.toString() : m.user);
    const share = parseFloat((amt / memberIds.length).toFixed(2));
    return memberIds.map((userId, idx) => ({
      user: userId,
      amount: idx === memberIds.length - 1 ? amt - share * (memberIds.length - 1) : share,
    }));
  }

  if (splitType === 'percentage') {
    return splitData.map((sd) => ({
      user: sd.user,
      amount: parseFloat(((sd.percentage / 100) * amt).toFixed(2)),
      percentage: sd.percentage,
    }));
  }

  // unequal / exact
  return splitData.map((sd) => ({
    user: sd.user,
    amount: parseFloat(Number(sd.amount).toFixed(2)),
  }));
}
