import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Transaction, Subscription, Goal, PurchaseAnalysis } from '../models/index.js';

// Helper: Seed realistic sample data for demo experience
const seedUserData = async (userId) => {
  try {
    // 1. Seed savings goals
    await Goal.create({
      userId,
      name: 'Emergency Fund Safety',
      targetAmount: 4500,
      currentAmount: 4500,
      deadline: '2026-12-31',
      category: 'Emergency Fund'
    });
    await Goal.create({
      userId,
      name: 'Tesla Deposit',
      targetAmount: 10000,
      currentAmount: 2500,
      deadline: '2027-06-30',
      category: 'Investment'
    });
    await Goal.create({
      userId,
      name: 'Tokyo Travel Fund',
      targetAmount: 5000,
      currentAmount: 1500,
      deadline: '2026-11-15',
      category: 'Vacation'
    });

    // 2. Seed subscriptions
    await Subscription.create({
      userId,
      name: 'Netflix Premium',
      cost: 15.99,
      billingCycle: 'monthly',
      category: 'Streaming',
      nextBillingDate: '2026-06-18'
    });
    await Subscription.create({
      userId,
      name: 'Gym Membership',
      cost: 50.00,
      billingCycle: 'monthly',
      category: 'Gym',
      nextBillingDate: '2026-06-25'
    });
    await Subscription.create({
      userId,
      name: 'ChatGPT Plus subscription',
      cost: 20.00,
      billingCycle: 'monthly',
      category: 'SaaS',
      nextBillingDate: '2026-07-02'
    });

    // 3. Seed ledger transactions
    await Transaction.create({
      userId,
      title: 'Monthly Base Salary',
      amount: 5000,
      type: 'income',
      category: 'Salary',
      date: '2026-06-01'
    });
    await Transaction.create({
      userId,
      title: 'Apartment Rental Payment',
      amount: 1450,
      type: 'expense',
      category: 'Housing',
      date: '2026-06-02'
    });
    await Transaction.create({
      userId,
      title: 'Weekly Grocery Haul',
      amount: 140,
      type: 'expense',
      category: 'Food',
      date: '2026-06-04'
    });
    await Transaction.create({
      userId,
      title: 'Electricity & Utility Bills',
      amount: 115,
      type: 'expense',
      category: 'Utilities',
      date: '2026-06-06'
    });
    await Transaction.create({
      userId,
      title: 'Weekend Dining Out',
      amount: 85,
      type: 'expense',
      category: 'Food',
      date: '2026-06-07'
    });

    // 4. Seed analysis history
    await PurchaseAnalysis.create({
      userId,
      productName: 'iPhone 16 Pro Max',
      price: 1199,
      category: 'Electronics',
      score: 82,
      recommendation: 'Buy Now',
      savingsAffectedPercent: 9.6,
      remainingBalance: 11301,
      hoursNeeded: 37.5,
      explanation: 'This purchase is highly affordable for you! The $1,199 price tag represents only 9.6% of your savings, leaving your emergency fund completely intact at $11,301 (well above your $4,500 target). Since it only requires 37.5 hours of work, you can buy this now without impacting your plans.',
      goalDelayText: 'Delays your goals by less than 1 week.',
      createdAt: '2026-06-08T10:30:00.000Z'
    });
    await PurchaseAnalysis.create({
      userId,
      productName: 'Gaming Desk Setup',
      price: 1850,
      category: 'Shopping',
      score: 48,
      recommendation: 'Not Recommended',
      savingsAffectedPercent: 14.8,
      remainingBalance: 10650,
      hoursNeeded: 57.8,
      explanation: 'We strongly advise against making this purchase right now. At $1,850, this setup represents 14.8% of your savings and compromises your emergency fund cushion target of $4,500. Consider waiting and saving more.',
      goalDelayText: 'Delays your goals by an average of 1.4 months.',
      createdAt: '2026-06-09T14:15:00.000Z'
    });
  } catch (err) {
    console.error('Failed to seed user data:', err);
  }
};

// Helper: Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please provide name, email, and password' });
    }

    // Check if user exists
    const normalizedEmail = email.toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail });

    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user with pre-defined financial benchmarks for a rich demo experience
    const user = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      monthlySalary: 5000,
      savingsBalance: 12500,
      hourlyRate: 32,
      emergencyFundMonths: 3
    });

    if (user) {
      // Seed mock records for immediate rich dashboard visuals
      await seedUserData(user._id.toString());

      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        token: generateToken(user._id),
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    const normalizedEmail = email.toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);

    if (isMatch) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        monthlySalary: user.monthlySalary,
        savingsBalance: user.savingsBalance,
        hourlyRate: user.hourlyRate,
        emergencyFundMonths: user.emergencyFundMonths,
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Server error fetching profile' });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.name = req.body.name || user.name;
      user.monthlySalary = req.body.monthlySalary !== undefined ? Number(req.body.monthlySalary) : user.monthlySalary;
      user.savingsBalance = req.body.savingsBalance !== undefined ? Number(req.body.savingsBalance) : user.savingsBalance;
      user.hourlyRate = req.body.hourlyRate !== undefined ? Number(req.body.hourlyRate) : user.hourlyRate;
      user.emergencyFundMonths = req.body.emergencyFundMonths !== undefined ? Number(req.body.emergencyFundMonths) : user.emergencyFundMonths;

      if (req.body.password) {
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(req.body.password, salt);
      }

      // Save user (handles both MongoDB mongoose saving and JsonModel updating)
      let updatedUser;
      if (process.env.MONGODB_URI) {
        updatedUser = await user.save();
      } else {
        updatedUser = await User.findByIdAndUpdate(req.user._id, user);
      }

      res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        monthlySalary: updatedUser.monthlySalary,
        savingsBalance: updatedUser.savingsBalance,
        hourlyRate: updatedUser.hourlyRate,
        emergencyFundMonths: updatedUser.emergencyFundMonths,
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error updating profile' });
  }
};

// @desc    Forgot/Reset password
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req, res) => {
  try {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
      return res.status(400).json({ message: 'Please provide email and new password' });
    }

    const normalizedEmail = email.toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({ message: 'User with this email does not exist' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await User.findByIdAndUpdate(user._id, { password: hashedPassword });

    res.json({ message: 'Password reset successful. You can now login with your new password.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Server error resetting password' });
  }
};
