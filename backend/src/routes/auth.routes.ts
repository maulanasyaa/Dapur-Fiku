import { Router } from 'express';
import { loginUser, me, registerUser } from '../controllers/auth.controller.js';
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

// me
router.get('/me', authenticate, me);

export default router;
