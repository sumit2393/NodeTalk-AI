import { Request, Response } from 'express';
import { authService } from './auth.service';
import { ApiResponse } from '../../shared/types';

export class AuthController {

  async register(req: Request, res: Response) {
    try {
      const result = await authService.register(req.body);
      const response: ApiResponse<typeof result> = {
        success: true,
        message: 'Registration successful',
        data: result
      };
      res.status(201).json(response);
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  async login(req: Request, res: Response) {
    try {
      const result = await authService.login(req.body);
      res.json({ success: true, message: 'Login successful', data: result });
    } catch (error: any) {
      res.status(401).json({ success: false, message: error.message });
    }
  }

  async refresh(req: Request, res: Response) {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        return res.status(400).json({ success: false, message: 'Refresh token required' });
      }
      const tokens = await authService.refresh(refreshToken);
      res.json({ success: true, message: 'Token refreshed', data: tokens });
    } catch (error: any) {
      res.status(401).json({ success: false, message: error.message });
    }
  }

  async logout(req: Request, res: Response) {
    try {
      const { refreshToken } = req.body;
      await authService.logout(refreshToken);
      res.json({ success: true, message: 'Logged out successfully' });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }
}

export const authController = new AuthController();