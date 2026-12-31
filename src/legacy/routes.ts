// @ts-nocheck -- old routes; each feature step removes its part
import { Router } from 'express'
import patientService from '@src/lib/patient'
import mongoose from 'mongoose'
import { format, isEqual } from 'date-fns'
import authenticate from '@src/middleware/authenticate'
import authorize from '@src/middleware/authorize'
import User from '@src/model/User'
import Patient from '@src/model/Patient'
import Doctor from '@src/model/Doctor'
import Appointment from '@src/model/Appointment'
import TestRecommendation from '@src/model/TestRecommendation'
import MedicinInstruction from '@src/model/MedicinInstruction'
import Prescription from '@src/model/Prescription'
import ApplyForAppointment from '@src/model/ApplyForAppointment'
import medicalRecordService from '@src/lib/medicalRecord'
import PromoCode from '@src/model/PromoCode'
import Blog from '@src/model/Blog'
import HealthHub from '@src/model/HealthHub'
import upload from '@src/middleware/upload'
import uploadOnCloudinary from '@src/infra/cloudinary'
import error from './error'

const router = Router()

/**PromoCode */
router.post('/api/promoCode',authenticate,authorize(['admin']),async(req,res,next)=>{
    const {creatorId,code,percentage,expiryDate,usageLimit}=req.body;
    try{
        const promoCode=await PromoCode.findOne({code})
    if(promoCode){
        return res.status(400).json({message:"Already use this promoCode"})
    }

    const newPromoCode=await PromoCode.create({
        creatorId,
        code,
        percentage
    })

    return res.status(200).json({message:"promoCode created successfully",newPromoCode})
    }catch(e){
        next(e)
    }
})

router.post('/api/promoCodeValidate',authenticate,authorize(['patient','healthHub']),async(req,res,next)=>{
    const {code,userId}=req.body
    const user=await User.findById({_id:userId})
    const promoCode=await PromoCode.findOne({code}).populate('creatorId','username role')
    if(!promoCode){
        return res.status(400).json({valid:false,message:"Invalid promo code"})
    }

    if(req.user.role==='patient') await patientService.setPromoCode(req.user._id,code)

    if(user?.role==='patient'){        const response={
            valid:'patient',
            percent:promoCode.percentage,
            author:promoCode?.creatorId
        }
        res.status(200).json(response)
    }
    if(user?.role==='healthHub'){
        res.status(200).json({valid:'notValid',percent:0,author:promoCode?.creatorId})
    }

    
    // const now=new Date()
    // if(now>promoCode.expiryDate){
    //     return res.status(400).json({valid:false,message:"Promo Code expired"})
    // }

    // if(promoCode.users.length >promoCode.usageLimit){
    //     return res.status(400).json({valid:false,message:"Promo code user is over"})
    // }
})

router.get('/api/promoCodes/:userId',authenticate,authorize(['patient','healthHub']),async(req,res,next)=>{
    const {userId}=req.params
    try{
        const promoCode=await PromoCode.findOne({creatorId:userId})
        if(!promoCode){
            res.status(400).json({message:'promoCode not found'})
        }
        res.status(200).json(promoCode)
    }catch(e){
        res.status(400).json({error:e.message})
    }
})

router.get('/api/promoCodes',authenticate,authorize(['admin']),async(req,res,next)=>{
    try{
        const promoCodes=await PromoCode.find().populate('creatorId')

        if(promoCodes.length===0) return null

    // Step 2: Filter only creatorIds that are healthHub role
    const healthHubCreators = promoCodes.filter(
      promo => promo.creatorId?.role === 'healthHub'
    ).map(promo => promo.creatorId._id);

    // Step 3: Get healthHub data for those users
    const healthHubs = await HealthHub.find({ _id: { $in: healthHubCreators } });

    // Step 4: Create a map for quick access
    const healthHubMap = new Map(healthHubs.map(h => [h._id.toString(), h]));

    // Step 5: Merge healthHub info into each promoCode (if applicable)
    const payload = promoCodes.map(promo => {
      const creatorIdStr = promo.creatorId?._id?.toString();
      const healthHub = promo.creatorId?.role === 'healthHub' ? healthHubMap.get(creatorIdStr) : null;

      return {
        _id:promo?._id,
        code:promo?.code,
        percentage:promo?.percentage,
        author:{
            username:promo?.creatorId?.username,
            role:promo?.creatorId?.role
        },
        healthHub: healthHub ? {
          pharmacyName: healthHub.pharmacyName,
          
        } : null
      };
    });
 
        res.status(200).json(payload)
    }catch(e){
        next(e)
    }
})

router.delete('/api/promoCodes/:id',authenticate,authorize(['admin']),async(req,res,next)=>{
    const{id}=req.params
    try{
        const deletedPromo=await PromoCode.findByIdAndDelete(id)
        if(!deletedPromo){
            res.status(400).json({message:"Promo Code not found"})
        }
        res.status(200).json({message:"Deleted Successfully"})
    }catch(e){
        next(e)
    }
})

router.patch('/api/promoCodes/:id',authenticate,authorize(['admin','healthHub']),async(req,res,next)=>{
    const {id}=req.params;
    const exitPromocode=await PromoCode.findById(id)
    if(!exitPromocode){
        res.status(404).json({message:'Not Found Any Promocode!'})
    }
    const promoCode=await PromoCode.findOne({code:req.body?.code})
    if(promoCode){
        res.status(400).json({message:'This code is already used!'})
    }
    try{
        const updatedData=await PromoCode.findByIdAndUpdate(id,{
            $set:{
                ...req.body
            }
        },{new:true})
        if(!updatedData){
            return res.status(400).json({message:"Promo Code Not Found?"})
        }
        res.status(200).json({message:"updated successfully"})

    }catch(e){
        next(e)
    }
})


export default router
