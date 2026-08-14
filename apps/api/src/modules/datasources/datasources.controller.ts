import { Request, Response } from 'express';
import { datasourcesService } from './datasources.service';
import { success } from 'zod/v4';
import { ca } from 'zod/v4/locales';

export class DatasourcesController {
    async upload(req:Request, res:Response){
        try{
            if(!req.file){
                return res.status(400).json({
                     error: 'No file uploaded',
                     success:false
                     });
            }
            const result =await datasourcesService.uploadFile(
                req.file,
                req.user!.orgId,
                req.user!.userId
            );
            res.status(200).json({
                message: 'File uploaded successfully',
                success: true,
                data: result
            })
        } catch (error:any) {
            console.error('Error occurred while fetching data sources:', error);
            return res.status(500).json({
                 error: 'Internal server error',
                 success:false,
                 message: error.message
                 });
        }

        //List all the data sources for the organization
    }

    async listDataSources(req:Request, res:Response){
        try{
            const result= await datasourcesService.listDatasources(
                req.user!.orgId,
            )
            res.json({
                success:true,
                data:result
            })

        }catch (error:any) {
            console.error('Error occurred while listing data sources:', error);
            return res.status(500).json({
                 error: 'Internal server error',
                 success:false,
                 message: error.message
                 });
        }
    }
}

export const datasourcesController = new DatasourcesController();