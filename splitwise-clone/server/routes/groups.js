const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  createGroup, getMyGroups, getGroup, updateGroup,
  addMembers, removeMember, leaveGroup, deleteGroup, getGroupAnalytics
} = require('../controllers/groupController');

router.route('/').get(protect, getMyGroups).post(protect, createGroup);
router.route('/:id').get(protect, getGroup).put(protect, updateGroup).delete(protect, deleteGroup);
router.post('/:id/members', protect, addMembers);
router.delete('/:id/members/:userId', protect, removeMember);
router.post('/:id/leave', protect, leaveGroup);
router.get('/:id/analytics', protect, getGroupAnalytics);

module.exports = router;
