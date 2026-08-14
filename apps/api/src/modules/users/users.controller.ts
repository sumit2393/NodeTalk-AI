import { Request, Response } from 'express';
import { usersService } from './users.service';


export class UserController{

    async getProfile(req:Request, res:Response){
        try{
  const user=await usersService.getProfile(req.user!.userId)
        res.json({success:true,message:'Profile fetched', data: user })
    }
    catch(error:any){
        res.status(400).json({success:false, message:error.message});
    }
}

async updateProfile(req:Request, res:Response){
try{
const updatedUser=await usersService.updateProfile(req.user!.userId, req.body)
res.json({success:true, message:'Profile updated', data: updatedUser})
}
catch(error:any){
    res.status(400).json({success:false, message:error.message});       
}
}}
export const userController = new UserController();