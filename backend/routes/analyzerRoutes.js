import express from 'express';
import {
  analyzePurchase,
  getAnalysisHistory,
  deleteAnalysis
} from '../controllers/analyzerController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.post('/', analyzePurchase);
router.get('/history', getAnalysisHistory);
router.delete('/history/:id', deleteAnalysis);

export default router;
