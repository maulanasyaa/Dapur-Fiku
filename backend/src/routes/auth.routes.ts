import { Router } from 'express';
import {
  loginUser,
  logoutUser,
  me,
  refreshUser,
  registerUser,
  updateMe,
} from '../controllers/auth.controller.js';
import { validate } from '../middlewares/validate.js';
import {
  loginUserSchema,
  registerUserSchema,
  updateUserProfileSchema,
} from '../validators/auth.validator.js';

import { authenticate } from '../middlewares/auth.js';
import { apiLimiter, authLimiter } from '../middlewares/rateLimit.js';

const router = Router();

// register
router.post('/register', authLimiter, validate(registerUserSchema), registerUser);

// login
router.post('/login', authLimiter, validate(loginUserSchema), loginUser);

// refresh (tidak perlu authenticate — token refresh bisa masih valid saat access kadaluwarsa)
router.post('/refresh', apiLimiter, refreshUser);

// logout (tidak perlu authenticate — tetap bisa bersihkan cookie walau token kadaluwarsa)
router.post('/logout', logoutUser);

// me
router.get('/me', authenticate, me);
router.patch('/me', authenticate, validate(updateUserProfileSchema), updateMe);

export default router;
