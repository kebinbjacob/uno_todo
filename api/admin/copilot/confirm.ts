import type { Request, Response } from 'express';
import { handleAdminCopilotConfirm } from '../../../src/server/adminCopilot.js';

export default async function handler(req: Request, res: Response) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  return handleAdminCopilotConfirm(req, res);
}
