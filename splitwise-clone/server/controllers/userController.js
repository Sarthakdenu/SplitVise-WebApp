const User = require('../models/User');
const Expense = require('../models/Expense');
const { getPairBalance, getMonthlyBreakdown, getCategoryBreakdown } = require('../utils/balanceCalculator');

// @desc    Get user profile
// @route   GET /api/users/:id
// @access  Private
exports.getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password -refreshToken -resetPasswordToken');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

// @desc    Update profile
// @route   PUT /api/users/profile
// @access  Private
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, preferences } = req.body;
    const updates = { name };
    if (preferences) updates.preferences = preferences;
    if (req.file) {
      // Store relative URL path for local file serving
      updates.avatar = `/uploads/avatars/${req.file.filename}`;
    }

    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true, runValidators: true });
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

// @desc    Search users
// @route   GET /api/users/search
// @access  Private
exports.searchUsers = async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) {
      return res.json({ success: true, users: [] });
    }

    const users = await User.find({
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
      ],
      _id: { $ne: req.user.id },
    })
      .select('name email avatar')
      .limit(10);

    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
};

// @desc    Get dashboard data
// @route   GET /api/users/dashboard
// @access  Private
exports.getDashboard = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate('groups', 'name category');

    // Get all expenses where user is involved
    const userExpenses = await Expense.find({
      $or: [{ paidBy: req.user.id }, { 'splitData.user': req.user.id }],
    })
      .populate('paidBy', 'name avatar')
      .populate('groupId', 'name')
      .sort({ date: -1 })
      .limit(10);

    // Monthly breakdown across all groups
    const allExpenses = await Expense.find({
      $or: [{ paidBy: req.user.id }, { 'splitData.user': req.user.id }],
    });

    const monthly = getMonthlyBreakdown(allExpenses);
    const categories = getCategoryBreakdown(allExpenses);

    res.json({
      success: true,
      recentActivity: userExpenses,
      monthlyBreakdown: monthly,
      categoryBreakdown: categories,
      groupCount: user.groups.length,
      friendCount: user.friends.length,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Change password
// @route   PUT /api/users/change-password
// @access  Private
exports.changePassword = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('+password');
    const { currentPassword, newPassword } = req.body;

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (err) {
    next(err);
  }
};
