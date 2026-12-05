import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError.js';
import { validateRegister } from '../utils/validators.js';
import { findUserByEmail, findUserById, createUser } from '../models/userModel.js';

// Creates a signed token that stores the user id and role.
function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export async function register(req, res) {
  const { name, email, password, phone, dietary } = req.body;

  const problem = validateRegister({ name, email, password });
  if (problem) throw new AppError(problem, 400);

  if (await findUserByEmail(email)) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const id = await createUser({ name: name.trim(), email, passwordHash, phone, dietary });
  const user = await findUserById(id);

  res.status(201).json({ success: true, token: signToken(user), user });
}

export async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) throw new AppError('Email and password are required', 400);

  const found = await findUserByEmail(email);
  const passwordOk = found && (await bcrypt.compare(password, found.password_hash));
  if (!passwordOk) throw new AppError('Invalid email or password', 401);

  const user = await findUserById(found.id);
  res.json({ success: true, token: signToken(user), user });
}

// Returns the logged-in user (used to keep the session after a page refresh).
export function me(req, res) {
  res.json({ success: true, user: req.user });
}
// Returns the logged-in user and when the token expires (used to restore a session).
export async function session(req, res) {
  const token = req.headers.authorization.split(' ')[1];
  const { exp } = jwt.decode(token);
  res.json({
    success: true,
    user: req.user,
    expiresAt: new Date(exp * 1000).toISOString(),
    secondsLeft: Math.max(0, exp - Math.floor(Date.now() / 1000)),
  });
}

// JWTs are stateless: the client logs out by deleting its token.
export function logout(req, res) {
  res.json({ success: true, message: 'Logged out. Please delete the token on the client.' });
}