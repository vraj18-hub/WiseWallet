import { GoogleGenerativeAI } from '@google/generative-ai';
import { Transaction, Subscription, Goal, PurchaseAnalysis, User } from '../models/index.js';

// Helper: Calculate average monthly expenses and details
const getFinancialSummary = async (userId, user) => {
  const transactions = await Transaction.find({ userId });
  const subscriptions = await Subscription.find({ userId });

  // Calculate monthly subscriptions cost
  const monthlySubscriptionCost = subscriptions.reduce((sum, sub) => {
    if (sub.billingCycle === 'monthly') {
      return sum + sub.cost;
    } else {
      return sum + (sub.cost / 12);
    }
  }, 0);

  // Calculate monthly transaction expenses
  // Let's sum up all expenses in the ledger
  const monthlyExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  // Let's estimate monthly expenses. If ledger has transactions, we take typical monthly expense
  // If ledger is empty, use a default estimated expense (e.g. 50% of salary, or 1000)
  const totalMonthlyExpenses = (monthlyExpenses > 0 ? monthlyExpenses : (user.monthlySalary * 0.6 || 1200)) + monthlySubscriptionCost;
  
  const freeCashFlow = Math.max(0, user.monthlySalary - totalMonthlyExpenses);
  
  return {
    totalMonthlyExpenses,
    monthlySubscriptionCost,
    freeCashFlow,
    savingsBalance: user.savingsBalance || 0,
    monthlySalary: user.monthlySalary || 0,
    hourlyRate: user.hourlyRate || 25,
    emergencyFundMonths: user.emergencyFundMonths || 3
  };
};

// @desc    Analyze a potential purchase
// @route   POST /api/analyze
// @access  Private
export const analyzePurchase = async (req, res) => {
  try {
    const { productName, price: rawPrice, category } = req.body;
    const userId = req.user._id.toString();

    if (!productName || !rawPrice || !category) {
      return res.status(400).json({ message: 'Please provide product name, price and category' });
    }

    const price = Number(rawPrice);
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // 1. Get Financial Profile
    const summary = await getFinancialSummary(userId, user);
    
    // 2. Run Financial Calculations
    const savingsAffectedPercent = summary.savingsBalance > 0 
      ? Number(((price / summary.savingsBalance) * 100).toFixed(1)) 
      : 100;

    const hoursNeeded = summary.hourlyRate > 0 
      ? Number((price / summary.hourlyRate).toFixed(1)) 
      : Number((price / 25).toFixed(1));

    const remainingBalance = summary.savingsBalance - price;
    
    const budgetImpactPercent = summary.freeCashFlow > 0 
      ? Number(((price / summary.freeCashFlow) * 100).toFixed(1)) 
      : 100;

    // Emergency Fund Calculations
    const emergencyFundTarget = summary.totalMonthlyExpenses * summary.emergencyFundMonths;
    const emergencyFundCurrent = summary.savingsBalance;
    const emergencyFundAfter = remainingBalance;
    
    let emergencyStatus = 'Healthy';
    if (emergencyFundAfter < 0) {
      emergencyStatus = 'Depleted';
    } else if (emergencyFundAfter < emergencyFundTarget) {
      emergencyStatus = 'Compromised';
    }

    // Goal Delay Impact
    const goals = await Goal.find({ userId });
    let goalDelayText = 'No active goals affected.';
    
    if (goals.length > 0) {
      // Average delay calculation based on free cash flow redirect
      const monthlyContribution = summary.freeCashFlow > 0 ? (summary.freeCashFlow * 0.5) : 200;
      const delayMonths = (price / monthlyContribution).toFixed(1);
      
      const primaryGoal = goals.reduce((prev, current) => {
        return (prev.targetAmount - prev.currentAmount) > (current.targetAmount - current.currentAmount) ? prev : current;
      });

      goalDelayText = `Delays your goals by an average of ${delayMonths} months. Specifically, it will set back your "${primaryGoal.name}" goal by ${((price / primaryGoal.targetAmount) * 10).toFixed(1)} weeks.`;
    }

    // Impulse Purchase Detector
    const isImpulse = price > (summary.monthlySalary * 0.1) || price > (summary.savingsBalance * 0.05);

    // Calculate Affordability Score (0-100)
    let score = 0;
    if (price <= summary.savingsBalance && summary.savingsBalance > 0) {
      // Component 1: Savings cushion (40%)
      const savingsCushion = Math.max(0, 100 * (1 - (price / summary.savingsBalance)));
      
      // Component 2: Cash Flow impact (30%)
      // If purchase costs less than 1 month free cash, max score. If it costs more than 3 months, low score.
      const cashFlowRatio = price / (summary.freeCashFlow > 0 ? summary.freeCashFlow : 500);
      const cashFlowCushion = Math.max(0, 100 * (1 - (cashFlowRatio / 3)));
      
      // Component 3: Emergency Fund preservation (30%)
      let emergencyCushion = 0;
      if (emergencyFundAfter >= emergencyFundTarget) {
        emergencyCushion = 100;
      } else if (emergencyFundAfter > 0) {
        emergencyCushion = (emergencyFundAfter / emergencyFundTarget) * 100;
      }

      score = Math.round((savingsCushion * 0.4) + (cashFlowCushion * 0.3) + (emergencyCushion * 0.3));
    } else {
      score = 0; // Can't afford it out of savings
    }

    // Determine Recommendation
    let recommendation = 'Not Recommended';
    if (score >= 75) {
      recommendation = 'Buy Now';
    } else if (score >= 50) {
      recommendation = 'Wait & Save';
    }

    // Future Savings Simulator (Trajectories: With vs Without purchase)
    const simulator = {
      monthlySavingsRate: summary.freeCashFlow,
      withoutPurchase: {
        m1: summary.savingsBalance + summary.freeCashFlow,
        m3: summary.savingsBalance + (summary.freeCashFlow * 3),
        m6: summary.savingsBalance + (summary.freeCashFlow * 6),
        m12: summary.savingsBalance + (summary.freeCashFlow * 12),
      },
      withPurchase: {
        m1: Math.max(0, remainingBalance + summary.freeCashFlow),
        m3: Math.max(0, remainingBalance + (summary.freeCashFlow * 3)),
        m6: Math.max(0, remainingBalance + (summary.freeCashFlow * 6)),
        m12: Math.max(0, remainingBalance + (summary.freeCashFlow * 12)),
      }
    };

    // 3. Generate Explanation (Gemini API or Fallback Engine)
    let explanation = '';
    const geminiKey = process.env.GEMINI_API_KEY;

    if (geminiKey) {
      try {
        const ai = new GoogleGenerativeAI(geminiKey);
        // Using gemini-1.5-flash as default stable API
        const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
        
        const prompt = `
          You are a witty, direct, and highly intelligent personal finance advisor.
          Analyze the following purchase request for a user:
          - Product: "${productName}"
          - Price: $${price}
          - Category: "${category}"
          
          User Financial Profile:
          - Monthly Net Income: $${summary.monthlySalary}
          - Total Monthly Expenses (including subscriptions): $${summary.totalMonthlyExpenses}
          - Current Savings Balance: $${summary.savingsBalance}
          - Monthly Free Cash Flow: $${summary.freeCashFlow}
          - Emergency Fund Target (Months of expenses to keep): ${summary.emergencyFundMonths} months (Target: $${emergencyFundTarget})
          
          Calculated Metrics:
          - Affordability Score: ${score}/100
          - Recommendation: ${recommendation}
          - Savings Impact: ${savingsAffectedPercent}% of savings affected
          - Remaining Savings if purchased: $${remainingBalance}
          - Hours of Working Life needed: ${hoursNeeded} hours
          - Active Goals: ${goals.map(g => `"${g.name}" ($${g.targetAmount}, saved $${g.currentAmount})`).join(', ') || 'None'}
          - Goal Delay Impact: ${goalDelayText}
          - Impulse Purchase Triggered: ${isImpulse ? 'Yes' : 'No'}

          Write a personalized, concise 3-4 sentence financial evaluation. 
          Use a friendly, direct tone. Point out the impact on their savings goals or emergency fund specifically.
          Give them one clear action item (e.g., "Wait 2 weeks", "Put $50 more into savings first", or "Enjoy the purchase!").
        `;

        const result = await model.generateContent(prompt);
        explanation = result.response.text();
      } catch (err) {
        console.error('Gemini API error, using rules fallback:', err);
      }
    }

    // Rules Fallback Explanation
    if (!explanation) {
      if (score >= 75) {
        explanation = `This is a highly affordable purchase for you! The $${price} price tag represents only ${savingsAffectedPercent}% of your current savings, leaving your emergency fund completely intact at $${remainingBalance} (well above your $${emergencyFundTarget} safety target). Since it only requires ${hoursNeeded} hours of work, you can buy this now without impacting your long-term plans.`;
      } else if (score >= 50) {
        explanation = `You can technically afford this, but it will put a squeeze on your budget. Buying the ${productName} will consume ${savingsAffectedPercent}% of your savings and compromise your emergency fund buffer, dropping you down to $${remainingBalance}. We recommend waiting a few weeks to cover this cost using your monthly free cash flow of $${summary.freeCashFlow} rather than draining your savings.`;
      } else {
        explanation = `We strongly advise against making this purchase right now. At $${price}, this item represents ${savingsAffectedPercent}% of your entire savings and exceeds your healthy cash flow limits. Purchasing this will leave you with just $${remainingBalance} in savings, which is below your emergency safety threshold of $${emergencyFundTarget}. Focus on building your savings and meeting your active goals first.`;
      }
    }

    // 4. Save to database
    const analysis = await PurchaseAnalysis.create({
      userId,
      productName,
      price,
      category,
      score,
      recommendation,
      savingsAffectedPercent,
      remainingBalance,
      hoursNeeded,
      explanation,
      goalDelayText,
      createdAt: new Date().toISOString()
    });

    res.status(201).json({
      _id: analysis._id,
      productName: analysis.productName,
      price: analysis.price,
      category: analysis.category,
      score: analysis.score,
      recommendation: analysis.recommendation,
      savingsAffectedPercent: analysis.savingsAffectedPercent,
      remainingBalance: analysis.remainingBalance,
      hoursNeeded: analysis.hoursNeeded,
      budgetImpactPercent,
      emergencyFundStatus: {
        target: emergencyFundTarget,
        current: emergencyFundCurrent,
        after: emergencyFundAfter,
        status: emergencyStatus
      },
      goalDelayText: analysis.goalDelayText,
      isImpulse,
      explanation: analysis.explanation,
      simulator,
      createdAt: analysis.createdAt
    });
  } catch (error) {
    console.error('Analyzer error:', error);
    res.status(500).json({ message: 'Server error during purchase analysis' });
  }
};

// @desc    Get all purchase analysis history for user
// @route   GET /api/analyze/history
// @access  Private
export const getAnalysisHistory = async (req, res) => {
  try {
    const history = await PurchaseAnalysis.find({ userId: req.user._id.toString() });
    res.json(history);
  } catch (error) {
    console.error('Error fetching analysis history:', error);
    res.status(500).json({ message: 'Server error fetching history' });
  }
};

// @desc    Delete a purchase analysis from history
// @route   DELETE /api/analyze/history/:id
// @access  Private
export const deleteAnalysis = async (req, res) => {
  try {
    const analysis = await PurchaseAnalysis.findById(req.params.id);

    if (!analysis) {
      return res.status(404).json({ message: 'Analysis not found' });
    }

    if (analysis.userId !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await PurchaseAnalysis.findByIdAndDelete(req.params.id);
    res.json({ message: 'Analysis history entry removed' });
  } catch (error) {
    console.error('Error deleting analysis:', error);
    res.status(500).json({ message: 'Server error deleting history entry' });
  }
};
