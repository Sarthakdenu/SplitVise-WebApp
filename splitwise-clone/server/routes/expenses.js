// routes/expenses.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { uploadReceipt } = require('../config/upload');
const {
  getGroupExpenses, addExpense, getExpense, updateExpense, deleteExpense,
  getGroupBalances, getMyBalances
} = require('../controllers/expenseController');

router.get('/my-balances', protect, getMyBalances);
router.get('/group/:groupId', protect, getGroupExpenses);
router.get('/group/:groupId/balances', protect, getGroupBalances);
router.post('/', protect, uploadReceipt.single('receipt'), addExpense);
router.route('/:id').get(protect, getExpense).put(protect, updateExpense).delete(protect, deleteExpense);

module.exports = router;
