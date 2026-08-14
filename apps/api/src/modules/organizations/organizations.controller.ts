import { organizationsService } from './organizations.service';
import { Request, Response } from 'express';


export class OrganizationsController {

    async getOrganization(req:Request, res:Response){
        try{
       const org= await organizationsService.getOrganization(req.user!.orgId);

      res.json({ success: true, message: 'Org fetched', data: org });

        
    }catch(error:any){
        res.status(400).json({success:false, message:error.message});
    }
    }
}
export const organizationsController = new OrganizationsController();