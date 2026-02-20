const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getGroupMessages, sendMessage, deleteMessage } = require('../controllers/messageController');

router.get('/group/:groupId', protect, getGroupMessages);
router.post('/', protect, sendMessage);
router.delete('/:id', protect, deleteMessage);

module.exports = router;
