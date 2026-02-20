/**
 * Balance Calculator with Smart Debt Simplification
 * Uses a greedy algorithm to minimize the number of transactions
 */

/**
 * Calculate net balances for all members in a group
 * Returns who owes whom and by how much
 */
function calculateGroupBalances(expenses, settlements, members) {
  // Initialize balance map: positive = is owed, negative = owes
  const balances = {};
  const memberIds = members.map((m) => (m.user._id || m.user).toString());

  memberIds.forEach((id) => {
    balances[id] = 0;
  });

  // Process expenses
  expenses.forEach((expense) => {
    const paidById = expense.paidBy._id
      ? expense.paidBy._id.toString()
      : expense.paidBy.toString();

    // Payer gets credit
    if (balances[paidById] !== undefined) {
      balances[paidById] += expense.amount;
    }

    // Split debtors get debited
    expense.splitData.forEach((split) => {
      const userId = split.user._id ? split.user._id.toString() : split.user.toString();
      if (balances[userId] !== undefined) {
        balances[userId] -= split.amount;
      }
    });
  });

  // Process settlements (reduce debts)
  settlements.forEach((settlement) => {
    const fromId = settlement.fromUser.toString();
    const toId = settlement.toUser.toString();

    if (balances[fromId] !== undefined) balances[fromId] += settlement.amount;
    if (balances[toId] !== undefined) balances[toId] -= settlement.amount;
  });

  // Generate simplified transactions
  const transactions = simplifyDebts(balances);

  // Build user-to-user debt map
  const debtMap = {};
  transactions.forEach(({ from, to, amount }) => {
    if (!debtMap[from]) debtMap[from] = {};
    debtMap[from][to] = amount;
  });

  return {
    netBalances: balances,
    transactions,
    debtMap,
  };
}

/**
 * Greedy algorithm to minimize transactions
 * Given net balances, find optimal settlements
 */
function simplifyDebts(balances) {
  const creditors = []; // people who are owed money
  const debtors = []; // people who owe money

  Object.entries(balances).forEach(([userId, balance]) => {
    if (balance > 0.01) creditors.push({ userId, amount: balance });
    else if (balance < -0.01) debtors.push({ userId, amount: Math.abs(balance) });
  });

  const transactions = [];

  let i = 0,
    j = 0;
  while (i < creditors.length && j < debtors.length) {
    const creditor = creditors[i];
    const debtor = debtors[j];

    const settleAmount = Math.min(creditor.amount, debtor.amount);
    const roundedAmount = parseFloat(settleAmount.toFixed(2));

    if (roundedAmount > 0) {
      transactions.push({
        from: debtor.userId,
        to: creditor.userId,
        amount: roundedAmount,
      });
    }

    creditor.amount -= settleAmount;
    debtor.amount -= settleAmount;

    if (creditor.amount < 0.01) i++;
    if (debtor.amount < 0.01) j++;
  }

  return transactions;
}

/**
 * Get balance between two specific users across all shared groups
 */
function getPairBalance(expenses, settlements, userId1, userId2) {
  let balance = 0; // positive = userId2 owes userId1

  expenses.forEach((expense) => {
    const paidById = expense.paidBy.toString();
    const splits = expense.splitData;

    if (paidById === userId1) {
      const split = splits.find((s) => s.user.toString() === userId2);
      if (split) balance += split.amount;
    } else if (paidById === userId2) {
      const split = splits.find((s) => s.user.toString() === userId1);
      if (split) balance -= split.amount;
    }
  });

  settlements.forEach((settlement) => {
    if (settlement.fromUser.toString() === userId2 && settlement.toUser.toString() === userId1) {
      balance -= settlement.amount;
    } else if (settlement.fromUser.toString() === userId1 && settlement.toUser.toString() === userId2) {
      balance += settlement.amount;
    }
  });

  return parseFloat(balance.toFixed(2));
}

/**
 * Get monthly expense breakdown for charts
 */
function getMonthlyBreakdown(expenses, months = 6) {
  const result = {};
  const now = new Date();

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    result[key] = { month: key, total: 0, categories: {} };
  }

  expenses.forEach((expense) => {
    const d = new Date(expense.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (result[key]) {
      result[key].total += expense.amount;
      result[key].categories[expense.category] =
        (result[key].categories[expense.category] || 0) + expense.amount;
    }
  });

  return Object.values(result);
}

/**
 * Get category breakdown
 */
function getCategoryBreakdown(expenses) {
  const categories = {};
  expenses.forEach((expense) => {
    categories[expense.category] = (categories[expense.category] || 0) + expense.amount;
  });

  return Object.entries(categories).map(([name, value]) => ({
    name,
    value: parseFloat(value.toFixed(2)),
  }));
}

module.exports = {
  calculateGroupBalances,
  simplifyDebts,
  getPairBalance,
  getMonthlyBreakdown,
  getCategoryBreakdown,
};
