import { Router } from 'express';
import { loginUser, logoutUser, me, registerUser } from '../controllers/auth.controller.js';
import { validate } from '../middlewares/validate.js';
import {
  loginUserSchema,
  registerUserSchema,
} from '../validators/auth.validator.js';

import { authenticate } from '../middlewares/auth.js';

const router = Router();

// register
router.post('/register', validate(registerUserSchema), registerUser);

// login
router.post('/login', validate(loginUserSchema), loginUser);

// logout (tidak perlu authenticate — tetap bisa bersihkan cookie walau token kadaluwarsa)
router.post('/logout', logoutUser);

// me
router.get('/me', authenticate, me);

export default router;
