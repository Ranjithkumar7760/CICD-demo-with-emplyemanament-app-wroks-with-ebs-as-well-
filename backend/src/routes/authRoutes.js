import { Router } from 'express';
import { body } from 'express-validator';
import * as controller from '../controllers/authController.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();
const credentials = [
  body('email').trim().isEmail().normalizeEmail().withMessage('A valid email is required'),
  body('password').isString().isLength({ min: 8, max: 72 }).withMessage('Password must be 8 to 72 characters')
];
router.post('/signup', [body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2 to 100 characters'), ...credentials], validateRequest, controller.signup);
router.post('/login', credentials, validateRequest, controller.login);
export default router;
