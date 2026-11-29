import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../db/database.js';
import { AppError } from '../middleware/errorHandler.js';
import { config } from '../config/env.js';

const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email });
const tokenFor = (user) => jwt.sign({ id: user.id, email: user.email, name: user.name }, config.auth.secret, { expiresIn: '8h' });

export async function signup({ name, email, password }) {
  const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows[0]) throw new AppError('An account with this email already exists', 409);
  const passwordHash = await bcrypt.hash(password, 12);
  const result = await query('INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email', [name, email, passwordHash]);
  const user = result.rows[0];
  return { user: publicUser(user), token: tokenFor(user) };
}

export async function login({ email, password }) {
  const result = await query('SELECT id, name, email, password_hash FROM users WHERE email = $1', [email]);
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) throw new AppError('Invalid email or password', 401);
  return { user: publicUser(user), token: tokenFor(user) };
}
