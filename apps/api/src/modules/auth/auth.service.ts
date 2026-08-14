import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { pgPool } from '../../config/database';
import { redis } from '../../config/redis';
import { env } from '../../config/env';
import { JwtPayload } from '../../shared/types';
import { RegisterInput, LoginInput } from './auth.schema';

export class AuthService {

  // Register
  async register(input: RegisterInput) {
    const { full_name, email, password, org_name } = input;

    // Check user exists
    const existing = await pgPool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );
    if (existing.rows.length > 0) {
      throw new Error('Email already registered');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create org slug
    const slug = org_name.toLowerCase().replace(/\s+/g, '-') + '-' + uuidv4().slice(0, 6);

    // Transaction — create org and user together
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');

      const orgResult = await client.query(
        'INSERT INTO organizations (name, slug) VALUES ($1, $2) RETURNING *',
        [org_name, slug]
      );
      const org = orgResult.rows[0];

      const userResult = await client.query(
        'INSERT INTO users (org_id, email, password, full_name, role) VALUES ($1, $2, $3, $4, $5) RETURNING *',
        [org.id, email, hashedPassword, full_name, 'OWNER']
      );
      const user = userResult.rows[0];

      await client.query('COMMIT');

      // Generate tokens
      const tokens = await this.generateTokens(user);

      return {
        user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role },
        org: { id: org.id, name: org.name, slug: org.slug },
        ...tokens
      };

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Login
  async login(input: LoginInput) {
    const { email, password } = input;

    const result = await pgPool.query(
      'SELECT u.*, o.name as org_name, o.slug as org_slug FROM users u JOIN organizations o ON u.org_id = o.id WHERE u.email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      throw new Error('Invalid credentials');
    }

    const user = result.rows[0];
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      throw new Error('Invalid credentials');
    }

    const tokens = await this.generateTokens(user);

    return {
      user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role },
      org: { id: user.org_id, name: user.org_name, slug: user.org_slug },
      ...tokens
    };
  }

  // Refresh Token
  async refresh(refreshToken: string) {
    try {
      const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as JwtPayload;

      // Check blacklist
      const blacklisted = await redis.get(`blacklist:${refreshToken}`);
      if (blacklisted) throw new Error('Token revoked');

      const result = await pgPool.query(
        'SELECT u.*, o.name as org_name FROM users u JOIN organizations o ON u.org_id = o.id WHERE u.id = $1',
        [payload.userId]
      );

      if (result.rows.length === 0) throw new Error('User not found');

      const tokens = await this.generateTokens(result.rows[0]);
      
      // Blacklist old refresh token
      await redis.setex(`blacklist:${refreshToken}`, 7 * 24 * 60 * 60, '1');

      return tokens;

    } catch {
      throw new Error('Invalid refresh token');
    }
  }

  // Logout
  async logout(refreshToken: string) {
    await redis.setex(`blacklist:${refreshToken}`, 7 * 24 * 60 * 60, '1');
  }

  // Generate Tokens
  private async generateTokens(user: any) {
    const payload: JwtPayload = {
      userId: user.id,
      orgId: user.org_id,
      role: user.role,
      email: user.email,
    };

    const accessToken = jwt.sign(payload, env.JWT_ACCESS_SECRET, {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN as any,
    });

    const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET, {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN as any,
    });

    return { accessToken, refreshToken };
  }
}

export const authService = new AuthService();