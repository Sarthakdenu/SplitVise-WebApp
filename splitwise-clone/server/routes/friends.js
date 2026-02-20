const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { sendFriendRequest, acceptFriendRequest, rejectFriendRequest, getFriends, getFriendRequests, removeFriend } = require('../controllers/friendController');

router.get('/', protect, getFriends);
router.get('/requests', protect, getFriendRequests);
router.post('/request/:userId', protect, sendFriendRequest);
router.put('/accept/:userId', protect, acceptFriendRequest);
router.put('/reject/:userId', protect, rejectFriendRequest);
router.delete('/:userId', protect, removeFriend);

module.exports = router;
