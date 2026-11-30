import { pgPool } from '../../config/database';

export class UsersService {

    async getProfile(userId: string) {
        const result = await pgPool.query(
            'SELECT u.id, u.email, u.full_name, u.role, u.is_verified,u.created_at,o.id as org_id, o.name as org_name, o.slug as org_slug From users u JOIN organizations o ON u.org_id=o.id where u.id=$1', [userId]);
        if (result.rows.length === 0) {
            throw new Error('User not found');
        }
        return result.rows[0];
    
}
async updateProfile(userId: string, data: { full_name?: string }) {
    const result = await pgPool.query(
      `UPDATE users 
       SET full_name = COALESCE($1, full_name),
           updated_at = NOW()
       WHERE id = $2
       RETURNING id, email, full_name, role`,
      [data.full_name, userId]
    );

    return result.rows[0];
  }
}
export const usersService = new UsersService();
