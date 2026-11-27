import { Router } from 'express';
import { loginUser, registerUser } from '../controllers/auth.controller.js';
import { validate } from '../middlewares/validate.js';
import {
  loginUserSchema,
  registerUserSchema,
} from '../validators/auth.validator.js';

const router = Router();

// register
router.post('/register', validate(registerUserSchema), registerUser);

// login
router.post('/login', validate(loginUserSchema), loginUser);

export default router;
