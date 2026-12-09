import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { extract, predict, summary } from '../controllers/ai.controller.js';
import { validate } from '../middlewares/validate.js';
import {
  extractSchema,
  predictSchema,
  summarySchema,
} from '../validators/ai.validator.js';

const router = Router();

// AI mengonsumsi token & bisa mahal — batasi dengan ketat.
router.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Terlalu banyak request AI, coba lagi nanti.',
    },
  })
);

router.post('/extract', validate(extractSchema), extract);
router.post('/predict', validate(predictSchema), predict);
router.post('/summary', validate(summarySchema), summary);

export default router;
