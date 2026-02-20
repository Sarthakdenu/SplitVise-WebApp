const User = require('../models/User');

// @desc    Send friend request
// @route   POST /api/friends/request/:userId
// @access  Private
exports.sendFriendRequest = async (req, res, next) => {
  try {
    const targetUser = await User.findById(req.params.userId);
    if (!targetUser) return res.status(404).json({ success: false, message: 'User not found' });
    if (req.params.userId === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot add yourself' });
    }

    const alreadyFriends = targetUser.friends.includes(req.user.id);
    if (alreadyFriends) {
      return res.status(400).json({ success: false, message: 'Already friends' });
    }

    const existingRequest = targetUser.friendRequests.find(
      (r) => r.from.toString() === req.user.id && r.status === 'pending'
    );
    if (existingRequest) {
      return res.status(400).json({ success: false, message: 'Request already sent' });
    }

    targetUser.friendRequests.push({ from: req.user.id, status: 'pending' });
    await targetUser.save();

    const io = req.app.get('io');
    const requester = await User.findById(req.user.id).select('name avatar');
    io.to(`user:${req.params.userId}`).emit('friend:request', { from: requester });

    res.json({ success: true, message: 'Friend request sent' });
  } catch (err) {
    next(err);
  }
};

// @desc    Accept friend request
// @route   PUT /api/friends/accept/:userId
// @access  Private
exports.acceptFriendRequest = async (req, res, next) => {
  try {
    const currentUser = await User.findById(req.user.id);
    const request = currentUser.friendRequests.find(
      (r) => r.from.toString() === req.params.userId && r.status === 'pending'
    );

    if (!request) {
      return res.status(404).json({ success: false, message: 'Friend request not found' });
    }

    request.status = 'accepted';
    currentUser.friends.push(req.params.userId);
    await currentUser.save();

    await User.findByIdAndUpdate(req.params.userId, {
      $addToSet: { friends: req.user.id },
    });

    const io = req.app.get('io');
    io.to(`user:${req.params.userId}`).emit('friend:accepted', { userId: req.user.id });

    res.json({ success: true, message: 'Friend request accepted' });
  } catch (err) {
    next(err);
  }
};

// @desc    Reject friend request
// @route   PUT /api/friends/reject/:userId
// @access  Private
exports.rejectFriendRequest = async (req, res, next) => {
  try {
    const currentUser = await User.findById(req.user.id);
    const request = currentUser.friendRequests.find(
      (r) => r.from.toString() === req.params.userId && r.status === 'pending'
    );

    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }

    request.status = 'rejected';
    await currentUser.save();

    res.json({ success: true, message: 'Request rejected' });
  } catch (err) {
    next(err);
  }
};

// @desc    Get friends list
// @route   GET /api/friends
// @access  Private
exports.getFriends = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate('friends', 'name email avatar lastSeen');
    res.json({ success: true, friends: user.friends });
  } catch (err) {
    next(err);
  }
};

// @desc    Get pending friend requests
// @route   GET /api/friends/requests
// @access  Private
exports.getFriendRequests = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate('friendRequests.from', 'name email avatar');
    const pending = user.friendRequests.filter((r) => r.status === 'pending');
    res.json({ success: true, requests: pending });
  } catch (err) {
    next(err);
  }
};

// @desc    Remove friend
// @route   DELETE /api/friends/:userId
// @access  Private
exports.removeFriend = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { $pull: { friends: req.params.userId } });
    await User.findByIdAndUpdate(req.params.userId, { $pull: { friends: req.user.id } });
    res.json({ success: true, message: 'Friend removed' });
  } catch (err) {
    next(err);
  }
};
