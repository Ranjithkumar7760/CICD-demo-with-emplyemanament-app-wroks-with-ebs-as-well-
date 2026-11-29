import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { AppError } from './errorHandler.js';

export function requireAuth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return next(new AppError('Authentication required', 401));
  try {
    req.user = jwt.verify(token, config.auth.secret);
    next();
  } catch {
    next(new AppError('Invalid or expired authentication token', 401));
  }
}
