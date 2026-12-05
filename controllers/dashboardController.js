import { getDashboardStats } from '../models/dashboardModel.js';

export async function getDashboard(req, res) {
  const stats = await getDashboardStats();
  res.json({ success: true, stats });
}