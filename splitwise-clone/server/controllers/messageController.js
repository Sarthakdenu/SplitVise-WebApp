// messageController.js
const Message = require('../models/Message');
const Group = require('../models/Group');

exports.getGroupMessages = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    const isMember = group.members.some((m) => m.user.toString() === req.user.id);
    if (!isMember) return res.status(403).json({ success: false, message: 'Not a member' });

    const total = await Message.countDocuments({ groupId, isDeleted: false });
    const messages = await Message.find({ groupId, isDeleted: false })
      .populate('sender', 'name avatar')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      success: true,
      messages: messages.reverse(),
      pagination: { total, page: Number(page), pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

exports.sendMessage = async (req, res, next) => {
  try {
    const { groupId, message } = req.body;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    const isMember = group.members.some((m) => m.user.toString() === req.user.id);
    if (!isMember) return res.status(403).json({ success: false, message: 'Not a member' });

    const newMessage = await Message.create({
      groupId,
      sender: req.user.id,
      message: message.trim(),
    });

    const populated = await newMessage.populate('sender', 'name avatar');

    // Broadcast via socket
    const io = req.app.get('io');
    io.to(`group:${groupId}`).emit('message:new', populated);

    res.status(201).json({ success: true, message: populated });
  } catch (err) {
    next(err);
  }
};

exports.deleteMessage = async (req, res, next) => {
  try {
    const msg = await Message.findById(req.params.id);
    if (!msg) return res.status(404).json({ success: false, message: 'Message not found' });
    if (msg.sender.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    msg.isDeleted = true;
    await msg.save();

    const io = req.app.get('io');
    io.to(`group:${msg.groupId}`).emit('message:deleted', { id: msg._id });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
