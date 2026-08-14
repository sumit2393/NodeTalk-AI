import { pgPool } from '../../config/database';
import { v4 as uuidv4 } from 'uuid';


export class OrganizationsService {

    async getOrganization(orgId: string) {
        const org = await pgPool.query(
       'SELECT o.*,COUNT(u.id)as member_count FROM organizations o LEFT JOIN  users u ON u.org.id=o.id WHERE o.id=$1 GROUP BY o.id',[orgId]);
          if (org.rows.length === 0) throw new Error('Organization not found');

       const members = await pgPool.query(
      `SELECT id, full_name, email, role, created_at
       FROM users WHERE org_id = $1`,
      [orgId]
    );

    return { ...org.rows[0], members: members.rows };
  }
      
        };
    
export const organizationsService = new OrganizationsService();
