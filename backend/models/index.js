import { createModel } from '../config/db.js';

// User Schema
const UserSchema = {
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  hourlyRate: { type: Number, default: 25 },
  monthlySalary: { type: Number, default: 0 },
  savingsBalance: { type: Number, default: 0 },
  emergencyFundMonths: { type: Number, default: 3 }
};

// Transaction (Income/Expense Ledger) Schema
const TransactionSchema = {
  userId: { type: String, required: true },
  title: { type: String, required: true },
  amount: { type: Number, required: true },
  type: { type: String, enum: ['income', 'expense'], required: true },
  category: { type: String, required: true },
  date: { type: String, required: true },
  isRecurring: { type: Boolean, default: false }
};

// Subscription Schema
const SubscriptionSchema = {
  userId: { type: String, required: true },
  name: { type: String, required: true },
  cost: { type: Number, required: true },
  billingCycle: { type: String, enum: ['monthly', 'yearly'], default: 'monthly' },
  category: { type: String, required: true },
  nextBillingDate: { type: String }
};

// Goal Schema
const GoalSchema = {
  userId: { type: String, required: true },
  name: { type: String, required: true },
  targetAmount: { type: Number, required: true },
  currentAmount: { type: Number, default: 0 },
  deadline: { type: String, required: true },
  category: { type: String, required: true }
};

// Purchase Analysis Schema
const PurchaseAnalysisSchema = {
  userId: { type: String, required: true },
  productName: { type: String, required: true },
  price: { type: Number, required: true },
  category: { type: String, required: true },
  score: { type: Number, required: true },
  recommendation: { type: String, required: true },
  savingsAffectedPercent: { type: Number, required: true },
  remainingBalance: { type: Number, required: true },
  hoursNeeded: { type: Number, required: true },
  explanation: { type: String, required: true },
  goalDelayText: { type: String },
  createdAt: { type: String, required: true }
};

export const User = createModel('User', UserSchema);
export const Transaction = createModel('Transaction', TransactionSchema);
export const Subscription = createModel('Subscription', SubscriptionSchema);
export const Goal = createModel('Goal', GoalSchema);
export const PurchaseAnalysis = createModel('PurchaseAnalysis', PurchaseAnalysisSchema);
