import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError.js';
import { findUserById } from '../models/userModel.js';

// protect: the request must carry a valid token ("Authorization: Bearer <token>").
export async function protect(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new AppError('Please log in first', 401);

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new AppError('Invalid or expired token', 401);
  }

  const user = await findUserById(payload.id);
  if (!user) throw new AppError('This account no longer exists', 401);

  req.user = user; // available to the next middleware / controller
  next();
}

// adminOnly: must come after protect.
export function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') throw new AppError('Admins only', 403);
  next();
}