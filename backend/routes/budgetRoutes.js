import express from 'express';
import {
  getTransactions,
  createTransaction,
  deleteTransaction,
  getSubscriptions,
  createSubscription,
  deleteSubscription,
  getGoals,
  createGoal,
  updateGoal,
  deleteGoal,
} from '../controllers/budgetController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Apply auth middleware to all budget routes
router.use(protect);

// Transaction Routes
router.route('/transactions')
  .get(getTransactions)
  .post(createTransaction);
router.delete('/transactions/:id', deleteTransaction);

// Subscription Routes
router.route('/subscriptions')
  .get(getSubscriptions)
  .post(createSubscription);
router.delete('/subscriptions/:id', deleteSubscription);

// Goal Routes
router.route('/goals')
  .get(getGoals)
  .post(createGoal);
router.route('/goals/:id')
  .put(updateGoal)
  .delete(deleteGoal);

export default router;
