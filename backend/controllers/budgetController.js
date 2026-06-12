import { Transaction, Subscription, Goal } from '../models/index.js';

// ==================== TRANSACTIONS (Ledger) ====================

// @desc    Get all transactions for logged in user
// @route   GET /api/budget/transactions
// @access  Private
export const getTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find({ userId: req.user._id.toString() });
    res.json(transactions);
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ message: 'Server error fetching transactions' });
  }
};

// @desc    Create a new transaction
// @route   POST /api/budget/transactions
// @access  Private
export const createTransaction = async (req, res) => {
  try {
    const { title, amount, type, category, date, isRecurring } = req.body;

    if (!title || !amount || !type || !category || !date) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    const transaction = await Transaction.create({
      userId: req.user._id.toString(),
      title,
      amount: Number(amount),
      type,
      category,
      date,
      isRecurring: !!isRecurring
    });

    res.status(201).json(transaction);
  } catch (error) {
    console.error('Error creating transaction:', error);
    res.status(500).json({ message: 'Server error creating transaction' });
  }
};

// @desc    Delete a transaction
// @route   DELETE /api/budget/transactions/:id
// @access  Private
export const deleteTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    // Verify ownership
    if (transaction.userId !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await Transaction.findByIdAndDelete(req.params.id);
    res.json({ message: 'Transaction removed' });
  } catch (error) {
    console.error('Error deleting transaction:', error);
    res.status(500).json({ message: 'Server error deleting transaction' });
  }
};


// ==================== SUBSCRIPTIONS ====================

// @desc    Get all subscriptions
// @route   GET /api/budget/subscriptions
// @access  Private
export const getSubscriptions = async (req, res) => {
  try {
    const subscriptions = await Subscription.find({ userId: req.user._id.toString() });
    res.json(subscriptions);
  } catch (error) {
    console.error('Error fetching subscriptions:', error);
    res.status(500).json({ message: 'Server error fetching subscriptions' });
  }
};

// @desc    Create a new subscription
// @route   POST /api/budget/subscriptions
// @access  Private
export const createSubscription = async (req, res) => {
  try {
    const { name, cost, billingCycle, category, nextBillingDate } = req.body;

    if (!name || !cost || !category) {
      return res.status(400).json({ message: 'Please provide name, cost and category' });
    }

    const subscription = await Subscription.create({
      userId: req.user._id.toString(),
      name,
      cost: Number(cost),
      billingCycle: billingCycle || 'monthly',
      category,
      nextBillingDate: nextBillingDate || new Date().toISOString().split('T')[0]
    });

    res.status(201).json(subscription);
  } catch (error) {
    console.error('Error creating subscription:', error);
    res.status(500).json({ message: 'Server error creating subscription' });
  }
};

// @desc    Delete a subscription
// @route   DELETE /api/budget/subscriptions/:id
// @access  Private
export const deleteSubscription = async (req, res) => {
  try {
    const subscription = await Subscription.findById(req.params.id);

    if (!subscription) {
      return res.status(404).json({ message: 'Subscription not found' });
    }

    // Verify ownership
    if (subscription.userId !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await Subscription.findByIdAndDelete(req.params.id);
    res.json({ message: 'Subscription removed' });
  } catch (error) {
    console.error('Error deleting subscription:', error);
    res.status(500).json({ message: 'Server error deleting subscription' });
  }
};


// ==================== SAVINGS GOALS ====================

// @desc    Get all savings goals
// @route   GET /api/budget/goals
// @access  Private
export const getGoals = async (req, res) => {
  try {
    const goals = await Goal.find({ userId: req.user._id.toString() });
    res.json(goals);
  } catch (error) {
    console.error('Error fetching goals:', error);
    res.status(500).json({ message: 'Server error fetching goals' });
  }
};

// @desc    Create a new savings goal
// @route   POST /api/budget/goals
// @access  Private
export const createGoal = async (req, res) => {
  try {
    const { name, targetAmount, currentAmount, deadline, category } = req.body;

    if (!name || !targetAmount || !deadline || !category) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    const goal = await Goal.create({
      userId: req.user._id.toString(),
      name,
      targetAmount: Number(targetAmount),
      currentAmount: currentAmount !== undefined ? Number(currentAmount) : 0,
      deadline,
      category
    });

    res.status(201).json(goal);
  } catch (error) {
    console.error('Error creating goal:', error);
    res.status(500).json({ message: 'Server error creating goal' });
  }
};

// @desc    Update a savings goal (e.g., add savings)
// @route   PUT /api/budget/goals/:id
// @access  Private
export const updateGoal = async (req, res) => {
  try {
    const { name, targetAmount, currentAmount, deadline, category } = req.body;
    const goal = await Goal.findById(req.params.id);

    if (!goal) {
      return res.status(404).json({ message: 'Goal not found' });
    }

    // Verify ownership
    if (goal.userId !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const updatedData = {};
    if (name !== undefined) updatedData.name = name;
    if (targetAmount !== undefined) updatedData.targetAmount = Number(targetAmount);
    if (currentAmount !== undefined) updatedData.currentAmount = Number(currentAmount);
    if (deadline !== undefined) updatedData.deadline = deadline;
    if (category !== undefined) updatedData.category = category;

    const updatedGoal = await Goal.findByIdAndUpdate(
      req.params.id,
      { $set: updatedData },
      { new: true }
    );

    res.json(updatedGoal);
  } catch (error) {
    console.error('Error updating goal:', error);
    res.status(500).json({ message: 'Server error updating goal' });
  }
};

// @desc    Delete a savings goal
// @route   DELETE /api/budget/goals/:id
// @access  Private
export const deleteGoal = async (req, res) => {
  try {
    const goal = await Goal.findById(req.params.id);

    if (!goal) {
      return res.status(404).json({ message: 'Goal not found' });
    }

    // Verify ownership
    if (goal.userId !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await Goal.findByIdAndDelete(req.params.id);
    res.json({ message: 'Goal removed' });
  } catch (error) {
    console.error('Error deleting goal:', error);
    res.status(500).json({ message: 'Server error deleting goal' });
  }
};
