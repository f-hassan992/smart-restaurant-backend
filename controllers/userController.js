import bcrypt from 'bcryptjs';
import { AppError } from '../utils/AppError.js';
import { validateRegister, validateUserUpdate, parseId } from '../utils/validators.js';
import {
  findUserByEmail, findUserById, createUser,
  getAllUsers, updateUserById, deleteUserById,
} from '../models/userModel.js';

// Merges the fields that were sent with the current user data.
function mergeUser(current, body, allowRole) {
  return {
    name: body.name !== undefined ? String(body.name).trim() : current.name,
    phone: body.phone !== undefined ? body.phone : current.phone,
    dietary: body.dietary !== undefined ? body.dietary : current.dietary,
    role: allowRole && body.role !== undefined ? body.role : current.role,
  };
}

// Any logged-in user edits ONLY their own profile (role cannot be changed here).
export async function updateProfile(req, res) {
  const problem = validateUserUpdate({ name: req.body.name, dietary: req.body.dietary });
  if (problem) throw new AppError(problem, 400);

  await updateUserById(req.user.id, mergeUser(req.user, req.body, false));
  res.json({ success: true, user: await findUserById(req.user.id) });
}

export async function getUsers(req, res) {
  const users = await getAllUsers();
  res.json({ success: true, count: users.length, users });
}

export async function getUser(req, res) {
  const id = parseId(req.params.id);
  if (!id) throw new AppError('Invalid user id', 400);

  const user = await findUserById(id);
  if (!user) throw new AppError('User not found', 404);
  res.json({ success: true, user });
}

export async function createUserByAdmin(req, res) {
  const { name, email, password, role = 'customer', phone, dietary } = req.body;

  const problem = validateRegister({ name, email, password }) || validateUserUpdate({ role, dietary });
  if (problem) throw new AppError(problem, 400);

  if (await findUserByEmail(email)) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const id = await createUser({ name: name.trim(), email, passwordHash, role, phone, dietary });
  res.status(201).json({ success: true, user: await findUserById(id) });
}

export async function updateUser(req, res) {
  const id = parseId(req.params.id);
  if (!id) throw new AppError('Invalid user id', 400);

  const problem = validateUserUpdate(req.body);
  if (problem) throw new AppError(problem, 400);

  const current = await findUserById(id);
  if (!current) throw new AppError('User not found', 404);

  if (id === req.user.id && req.body.role && req.body.role !== 'admin') {
    throw new AppError('You cannot remove your own admin role', 400);
  }

  await updateUserById(id, mergeUser(current, req.body, true));
  res.json({ success: true, user: await findUserById(id) });
}

export async function removeUser(req, res) {
  const id = parseId(req.params.id);
  if (!id) throw new AppError('Invalid user id', 400);
  if (id === req.user.id) throw new AppError('You cannot delete your own account', 400);

  const deleted = await deleteUserById(id);
  if (!deleted) throw new AppError('User not found', 404);
  res.json({ success: true, message: 'User deleted' });
}