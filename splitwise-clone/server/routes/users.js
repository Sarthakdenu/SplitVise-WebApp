// routes/users.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getUser, updateProfile, searchUsers, getDashboard, changePassword } = require('../controllers/userController');
const { uploadAvatar } = require('../config/upload');

router.get('/search', protect, searchUsers);
router.get('/dashboard', protect, getDashboard);
router.put('/profile', protect, uploadAvatar.single('avatar'), updateProfile);
router.put('/change-password', protect, changePassword);
router.get('/:id', protect, getUser);

module.exports = router;
