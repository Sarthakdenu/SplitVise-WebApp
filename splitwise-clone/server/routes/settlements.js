const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { createSettlement, getGroupSettlements, getSettlementSuggestions, getMySettlements } = require('../controllers/settlementController');

router.post('/', protect, createSettlement);
router.get('/my', protect, getMySettlements);
router.get('/group/:groupId', protect, getGroupSettlements);
router.get('/group/:groupId/suggestions', protect, getSettlementSuggestions);

module.exports = router;
