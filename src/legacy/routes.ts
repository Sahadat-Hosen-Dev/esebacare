// @ts-nocheck -- old routes; each feature step removes its part
import { Router } from 'express'
import SSLCommerzPayment from 'sslcommerz-lts'
import { v4 as uuidv4 } from 'uuid'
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
import MedicalRecord from '@src/model/MedicalRecord'
import PromoCode from '@src/model/PromoCode'
import Blog from '@src/model/Blog'
import HealthHub from '@src/model/HealthHub'
import upload from '@src/middleware/upload'
import uploadOnCloudinary from '@src/infra/cloudinary'
import error from './error'

const router = Router()
const is_live = false //true for live, false for sandbox
const storeId = process.env.STORE_ID
const storePassword = process.env.STORE_PASSWORD

/**User */
router.get('/api/users',authenticate,authorize(['admin']),async(req,res,next)=>{
    const users=await User.find({
        accountVerified:true
    }).select('-password -resetPasswordToken -resetPasswordExpire -verificationCode -verificationCodeExpire')

    const allUsers = await users.reduce(async (accPromise, cur) => {
        const acc = await accPromise;
        if(cur.role==='patient' || cur.role==='admin'){
            acc.push(cur)
        }
        if(cur.role==='healthHub'){
            acc.push(cur)
        }
        if (cur.role === 'doctor') {
            const findDoctor = await Doctor.findById(cur._id); // ✅ No ObjectId needed
            if (findDoctor?.isValid) {
                acc.push(cur);
            }
        }
        return acc;
    }, Promise.resolve([]));
    res.status(200).json(allUsers)
})

router.delete('/api/users/:id',authenticate,authorize(['admin']),async(req,res)=>{
    const {id}=req.params
    const user=await User.findById(id)
    user?.role==='patient' && await Patient.findByIdAndDelete(id)
    user?.role==='doctor' && await Doctor.findByIdAndDelete(id)

    if(user?.role==='healthHub'){
        await HealthHub.findByIdAndDelete(id)
        await PromoCode.deleteOne({ creatorId:id });
    }

    await User.findByIdAndDelete(id)
    
    res.status(200).json({message:'User Deleted Successfully'})
})


/**Patient*/
router.get('/api/patient/:id',authenticate,authorize(['patient']),async(req,res)=>{
    const {id}=req.params
    
    const user=await Patient.findById(id).populate({
        path: 'appointments',
        populate: [
            { path: 'testRecommendation' },
            {path:'patient'},
            {path:'doctor'},
            {path:'prescription',
                populate:'medicinInstructions'
            }
        ]
    })
    res.status(200).json(user)
})

router.patch('/api/patient/:id',authenticate,authorize(['patient']),async(req,res,error)=>{
    const {id}=req.params
    try{
        const updateFields = Object.keys(req.body).reduce((acc, key) => {
            acc[`profile.${key}`] = req.body[key];
            return acc;
        }, {});
        const updatedPatient=await Patient.findByIdAndUpdate(id,
            {$set: updateFields},
            {new:true}
        )
        res.status(200).json({message:'Patient updated successfully',updatedPatient})
    }catch(e){
        next(error)
    }
    
})

router.delete('/api/patients/:id',authenticate,authorize(['patient']),async(req,res)=>{
    const {id}=req.params
    const deletedPatient=await Patient.findByIdAndDelete(id)
    res.status(200).json({message:'Deleted Successfully'})
})

router.patch('/api/patientAppointment/:id',authenticate,authorize(['patient']),async(req,res)=>{
    //Body:(appointmentID,doctorID)
    const {id}=req.params
    const {appointmentID,doctorID}=req.body
    const updatedAppointment=await Patient.findByIdAndUpdate(id,{
        $pull:{appointments:appointmentID}
    },{new:true})

    if(updatedAppointment){
        await MedicalRecord.create({
            medicalRecord:appointmentID
        })
    }

    /**If permanently delete Appointment */
    // const doctor=await Doctor.findOne({
    //     _id:doctorID,
    //     appointments:appointmentID
    // })
    // if(!doctor){
    //     await Appointment.findByIdAndDelete(appointmentID)
    // }

    res.status(200).json({message:'Updated Successfully'})
})

router.patch('/api/patientImage/:id',authenticate,authorize(['patient']),upload.single('image'),async(req,res)=>{
    const {id}=req.params
    const localFilePath=req.file?.path
    const cloudinaryResponse=await uploadOnCloudinary(localFilePath)
    const imageUrl=cloudinaryResponse.url 
    await Patient.findByIdAndUpdate(id,{
        $set:{
            image:imageUrl
        }
    })
    res.status(200).json({message:'update successfully'})
})


/**Doctor */
router.get('/api/doctors',async(req,res,next)=>{
    try{
        const doctors=await Doctor.find({isValid:true}).populate('applyForAppointments').populate({
            path:'appointments',
            populate:[
                {path:'testRecommendation'},
                {path:'prescription',
                    populate:'medicinInstructions'
                }
            ]
        })
        res.status(200).json(doctors)
    }catch(e){
        next(error)
    }
})

router.get('/api/doctors/requested',authenticate,authorize(['admin']),async(req,res,next)=>{
        
        try{
            const verifiedUserIds = await User.find({ accountVerified: true }, '_id');

            const doctors = await Doctor.find({
            isValid: false,
            _id: { $in: verifiedUserIds.map(user => user._id) }
            })
            res.status(200).json(doctors)
        }catch(e){
            next(error)
        }
})

router.get('/api/doctors/:id',async(req,res)=>{

    const {id}=req.params
    const doctor=await Doctor.findById(id).populate('applyForAppointments').populate({
        path: 'appointments',
        populate: [
            {path: 'testRecommendation'},
            {path:'patient'},
            {path:'doctor'},
            {path:'prescription',
                populate:'medicinInstructions'
            }
        ]
    })
    res.status(200).json(doctor)
})

router.patch('/api/doctors/:id',authenticate,authorize(['doctor','admin']),async(req,res)=>{
    const {id}=req.params
    const updatedFormData=req.body
    const updatedDoctor=await Doctor.findByIdAndUpdate(id,
        {$set: updatedFormData },
        {new:true}
    )
    res.status(200).json(updatedDoctor)
})

router.patch('/api/doctorSchedule/:doctorID',authenticate,authorize(['doctor']),async(req,res)=>{
    const {doctorID}=req.params
    const {schedule}=req.body
    const doctor=await Doctor.findById(doctorID)
    
    const scheduleDate=doctor?.schedule[0]?.date 
    const localDate=new Date()
    const scheduleMonth=scheduleDate && format(scheduleDate,"M")
    const localMonth=format(localDate,"M")

    const areMonthsEqual=isEqual(scheduleMonth,localMonth)
    if(areMonthsEqual){
        return res.status(400).json({message:"Schedule already updated for this month"})
    }

    const updatedDoctor=await Doctor.findByIdAndUpdate(doctorID,
        {$set: {schedule:schedule}},
        {new:true}
    )
    res.status(200).json(updatedDoctor)
})

router.delete('/api/doctors/:id',authenticate,authorize(['doctor']),async(req,res)=>{
    const {id}=req.params
    const deletedDoctor=await Doctor.findByIdAndDelete(id)
    res.status(200).json({message:'Deleted Successfully'})
})

router.patch('/api/doctorAppointment/:id',authenticate,authorize(['doctor','patient']),async(req,res)=>{
    const {id}=req.params
    const {appointmentID,patientID}=req.body
    const updatedDoctorAppointment=await Doctor.findByIdAndUpdate(id,{
        $pull:{appointments:appointmentID}
    },{new:true})

    /**If permanently delete Appointment */
    // const patient=await Patient.findOne({
    //     _id:patientID,
    //     appointments:appointmentID
    // })
    // if(!patient){
    //     await Appointment.findByIdAndDelete(appointmentID)
    // }
    res.status(200).json({message:'Updated Successfully'})
})

router.patch('/api/doctorImage/:id',authenticate,authorize(['doctor']),upload.single('image'),async(req,res)=>{
    const {id}=req.params
    const localFilePath=req.file?.path
    const cloudinaryResponse=await uploadOnCloudinary(localFilePath)
    const imageUrl=cloudinaryResponse.url 
    await Doctor.findByIdAndUpdate(id,{
        $set:{
            profile:imageUrl
        }
    })
    res.status(200).json({message:'update successfully'})
})

router.patch('/api/doctorScheduleSlotStatus',authenticate,authorize(['doctor']),async(req,res)=>{
    const {doctorID,slotID,scheduleID,time,status}=req.body
    const result = await Doctor.updateOne(
        { 
          _id: doctorID, 
          "schedule._id":scheduleID,
          "schedule.slots._id":slotID
        },
        {
          $set: {
            "schedule.$[schedule].slots.$[slot].status": status,
            "schedule.$[schedule].slots.$[slot].time": time,
          }
        },
        {
            arrayFilters: [{ "slot._id": slotID},{"schedule._id":scheduleID}],
          }
      );
  
      if (result.modifiedCount > 0) {
        // console.log("Slot status updated successfully");
        res.status(200).json({message:'Slot status updated successfully'})
    } else {
        // console.log("No slot found or already updated");
        res.status(200).json({message:'No slot found or already updated'})
      }
})

router.patch('/api/doctorScheduleStatus',authenticate,authorize(['doctor']),async(req,res)=>{
    const {doctorID,scheduleID,status}=req.body
    const result = await Doctor.updateOne(
        { 
          _id: doctorID, 
          "schedule._id":scheduleID,
        },
        {
          $set: {
            "schedule.$[schedule].status":status
          }
        },
        {
            arrayFilters: [{"schedule._id":scheduleID}],
          }
      );
  
      if (result.modifiedCount > 0) {
        // console.log("Slot status updated successfully");
        res.status(200).json({message:'Slot status updated successfully'})
    } else {
        // console.log("No slot found or already updated");
        res.status(200).json({message:'No slot found or already updated'})
      }
})


//create slot:
router.patch('/api/doctors/:doctorID/schedule/:scheduleID',authenticate,authorize(['doctor']),async(req,res)=>{
    const {doctorID,scheduleID}=req.params
    try{
        const updatedResult=await Doctor.updateOne(
            {_id:doctorID, "schedule._id":scheduleID},
            {
                $push:{
                    "schedule.$.slots":{
                        _id:new mongoose.Types.ObjectId(),
                        time:'0:00 AM',
                        status:'unavailable'
                    }
                }
            }
        );
        res.status(200).json({message:"slot added successfully"})

    }catch(error){
        console.log(error)
        res.status(500).json({message:"server error",error:error.message})
    }

})

//delete slot:
router.delete("/api/doctors/:doctorID/schedule/:scheduleID/slot/:slotID",authenticate,authorize(['doctor']),async (req, res) => {
    const { doctorID, scheduleID, slotID } = req.params;
  
    try {
      // Update the specific schedule by pulling the slot with the given slotId
      const updateResult = await Doctor.updateOne(
        { _id: doctorID, "schedule._id": scheduleID },
        {
          $pull: {
            "schedule.$.slots": { _id: slotID },
          },
        }
      );
  
      // Check if the slot was found and removed
      if (updateResult.nModified === 0) {
        return res.status(404).json({ message: "Slot or schedule not found" });
      }
  
      res.status(200).json({ message: "Slot deleted successfully" });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error", error: error.message });
    }
  });


/**Appointment */
router.post('/api/appointment',authenticate,authorize(['patient','healthHub']),async(req,res)=>{
    console.log(req.body)
    const {date, time, googleMeetLink, patientID, doctorID}=req.body
    try{
        if (!date || !time || !googleMeetLink || !patientID || !doctorID) {
            return res.status(400).json({ message: 'All fields are required' });
        }
        const appointment=await Appointment.create({
            date,
            time,
            googleMeetLink,
            patient:patientID,
            doctor:doctorID,
        })
        res.status(200).json(appointment)
    }catch(e){
        next(error)
    }
})

router.get('/api/appointments',authenticate,authorize(['doctor','healthHub','admin','patient']),async(req,res)=>{
    const appointment=await Appointment.find().sort('-createdAt').populate('patient').populate('doctor').populate('testRecommendation').populate({
        path: 'prescription',
        populate: {
            path: 'medicinInstructions', 
        },
    })
    res.status(200).json(appointment)
})

router.delete('/api/appointments/:id',authenticate,authorize(['admin']),async(req,res)=>{
    const {id}=req.params
    const deletedAppointment=await Appointment.findByIdAndDelete(id)
    res.status(200).json({message:"Deleted Successfully!"})
    if(deletedAppointment){
        await MedicalRecord.create({
            medicalRecord:id
        })
    }
})

router.patch('/api/appointments/:id',authenticate,authorize(['doctor']),async(req,res)=>{
    const {id}=req.params
    const {date,time,googleMeetLink,reqApplyedID,status}=req.body
    const updatedAppointment=await Appointment.findByIdAndUpdate(id,{
        $set: {
            date,
            time,
            googleMeetLink,
            status
        }
    },{new:true})
    await Doctor.findByIdAndUpdate(updatedAppointment.doctor,{
        $push:{appointments:updatedAppointment._id}
    })
    await ApplyForAppointment.findByIdAndDelete(reqApplyedID)
    await Doctor.findByIdAndUpdate(updatedAppointment.doctor,{
        $pull:{applyForAppointments:reqApplyedID}
    })
    res.status(200).json({message:'Updated Successfully',updatedAppointment})
})

router.get('/api/appointments/:id',authenticate,authorize(['patient','healthHub','doctor']),async(req,res)=>{
    const {id}=req.params
    const appointment=await Appointment.findById(id).populate('patient').populate('doctor').populate('testRecommendation').populate({
        path: 'prescription',
        populate: {
            path: 'medicinInstructions', 
        },
    })
    res.status(200).json(appointment)
})

router.patch('/api/appointments/status/:id',authenticate,authorize(['doctor']),async(req,res)=>{
    
    const {id}=req.params
     await Appointment.findByIdAndUpdate(id,{
        $set: {
            status:"completed"
        }
    },{new:true})
    res.status(200).json({success:true,message:"updated status"})
})

router.patch('/api/appointments/referredPayment/:id',authenticate,authorize(['admin']),async(req,res)=>{
    const {id}=req.params
    const {referredPayment}=req.body
     await Appointment.findByIdAndUpdate(id,{
        $set: {
            referredPayment
        }
    },{new:true})
    res.status(200).json({success:true,message:"updated referredPayment"})
})


/**TestRecommendation */
router.post('/api/testRecommendations',authenticate,authorize(['doctor']),async(req,res)=>{
    const {testName,image,apppintmentID}=req.body
    const testRecommendation=await TestRecommendation.create({
        testName,
        image
    })
    await Appointment.findByIdAndUpdate(
        apppintmentID,
        {$push:{testRecommendation:testRecommendation._id}},
        {new:true}
    )
    res.status(200).json(testRecommendation)
})

router.patch('/api/testRecommendations/:id',authenticate,authorize(['patient','healthHub']),upload.single('image'),async(req,res)=>{
    const {id}=req.params
    const localFilePath=req.file.path //uploads\1734292049754-download.jpeg
    const cloudinaryResponse=await uploadOnCloudinary(localFilePath)
    const imageUrl=cloudinaryResponse.url 

    const updatedTest=await TestRecommendation.findByIdAndUpdate(id,{
        $set:{image:imageUrl}
    },{new:true})
    res.status(200).json({message:'Updated Successfully',updatedTest})
})

router.delete('/api/testRecommendations/:id',authenticate,authorize(['doctor']),async(req,res)=>{
    const {id}=req.params
    const deletedTest=await TestRecommendation.findByIdAndDelete(id)
    res.status(200).json({message:'Deleted Successfully'})
})



/**Prescription */
router.post('/api/prescriptions',authenticate,authorize(['doctor']),async(req,res)=>{
    const {problem,appointmentID}=req.body
    const prescription=await Prescription.create({
        problem
    })
    const appointment=await Appointment.findById(appointmentID)
    if(appointment.prescription) return res.status(400).json({message:'Already create an prescription'})
    await Appointment.findByIdAndUpdate(appointmentID,{
        $set:{prescription:prescription._id}
    })
    // const updated= await Appointment.findByIdAndUpdate(appointmentID,{
    //     $set: {
    //         status:"completed"
    //     }
    // },{new:true})
    res.status(200).json(prescription)
})

router.patch('/api/prescriptions/:id',authenticate,authorize(['doctor']),async(req,res)=>{
    const {id}=req.params
    console.log(id)
    const {updatedData}=req.body
    console.log(updatedData)
    try{
        await Prescription.findByIdAndUpdate(id,{
            $set:{
                ...updatedData
            }
        },{new:true})
        res.status(200).json({message:'Updated Successfully'})
    }catch(e){
        console.log(e)
    }
})

router.delete('/api/prescriptions/:id',authenticate,authorize(['doctor']),async(req,res)=>{
    const {id}=req.params
    await Prescription.findByIdAndDelete(id)
    res.status(200).json({message:'Deleted Successfully'})
})

router.get('/api/prescriptions/:id',authenticate,authorize(['doctor','patient','healthHub']),async(req,res)=>{
    const {id}=req.params
    const prescription=await Prescription.findById(id).populate("medicinInstructions")
    res.status(200).json(prescription)
})



/**MedicinInstructions */
router.post('/api/medicinInstructions',authenticate,authorize(['doctor']),async(req,res)=>{
    const {medicinName,dosage,frequency,duration,prescriptionID}=req.body
    const medicinInstruction=await MedicinInstruction.create({
        medicinName,
        dosage,
        frequency,
        duration
    })
    await Prescription.findByIdAndUpdate(prescriptionID,{
        $push:{medicinInstructions:medicinInstruction._id}
    })

    res.status(200).json(medicinInstruction)
})

router.patch('/api/medicinInstructions/:id',authenticate,authorize(['doctor']),async(req,res)=>{
    const {id}=req.params
    const {medicinName,dosage,frequency,duration}=req.body
    const updatedMedicin=await MedicinInstruction.findByIdAndUpdate(id,{
        $set:{
            medicinName,
            dosage,
            frequency,
            duration
        }
    },{new:true})
    res.status(200).json({message:'Updated Successfully',updatedMedicin})
})

router.delete('/api/medicinInstructions/:id',authenticate,authorize(['doctor']),async(req,res)=>{
    const {id}=req.params
    const deletedMedicin=await MedicinInstruction.findByIdAndDelete(id)
    res.status(200).json({message:'Deleted Successfully'})
})


/**Apply for Appointment */
router.post('/api/applyForAppointments',authenticate,authorize(['patient','healthHub']),async(req,res)=>{
    const {date,patientName,doctorID,status,patientID}=req.body
    const appointment= await Appointment.create({
        patient:patientID,
        doctor:doctorID
    })
    const applyForAppointment=await ApplyForAppointment.create({
        date,
        patientName,
        doctorID,
        appointmentID:appointment._id,
        status
    })
    await Doctor.findByIdAndUpdate(doctorID,{
        $push:{applyForAppointments:applyForAppointment._id}
    },)


    await Patient.findByIdAndUpdate(patientID,{
        $push:{appointments:appointment._id}
    })
    res.status(200).json(applyForAppointment)
})

router.patch('/api/applyForAppointments/:id',authenticate,authorize(['doctor']),async(req,res)=>{
    const {id}=req.params
    const {status}=req.body
    const updatedApply=await ApplyForAppointment.findByIdAndUpdate(id,{
        $set:{status}
    },{new:true})
    res.status(200).json({message:'Updated Successfully'})
})

router.delete('/api/applyForAppointments/:id',authenticate,authorize(['doctor']),async(req,res)=>{
    const {id}=req.params
    const deletedApply=await ApplyForAppointment.findByIdAndDelete(id)

    await Appointment.findByIdAndUpdate(deletedApply.appointmentID,{
        $set:{
            status:'cancelled'
        }
    })

    await Doctor.findByIdAndUpdate(deletedApply.doctorID,{
        $push:{appointments:deletedApply.appointmentID}
    })

    await Doctor.findByIdAndUpdate(deletedApply.doctorID,{
        $pull:{applyForAppointments:deletedApply._id}
    })
    res.status(200).json({message:'Deleted Successfully'})
})


/**Medical Record */
router.post('/api/medicalRecord',async(req,res)=>{
    const {appointmentID}=req.body
    const medicalRecord=await MedicalRecord.create({
        medicalRecord:appointmentID
    })
    res.status(200).json(medicalRecord)
})

router.get('/api/medicalRecord',async(req,res)=>{
    const medicalRecord=await MedicalRecord.find().populate({
        path:'medicalRecord',
        populate:[
            {path:'patient'},
            {path:'doctor'},
            {path:'testRecommendation'},
            {path:'prescription',
                populate:'medicinInstructions'
            }
        ]
    })
    res.status(200).json(medicalRecord)
})


/**SSL Commerz */
router.post('/api/initApplyForPayment',authenticate,authorize(['patient','healthHub']),async(req, res) => {
    
    const {patientID='',doctorID,scheduleID,slotID,timeValue,dateValue,age,dateOfBirth,fullName,gender,height,totalFee,weight,referenceHealhtHubID=''}=req.body
    console.log(req.body)

    if(!doctorID || !scheduleID || !slotID || !timeValue || !dateValue || !age || !dateOfBirth || !fullName || !gender || !height || !totalFee || !weight){
       return res.status(400).json({message:'Invalid Data! All Filled must be required.'})
    }

    let applyAppointmentID=null;
    let appointmentID=null;
    const transactionId =uuidv4()

    const appointment= await Appointment.create({
        date:dateValue,
        time:timeValue,
        googleMeetLink:"",
        patientDetails:{
            fullName,
            dateOfBirth,
            age,
            gender,
            height,
            weight
        },
        patient:patientID ?? undefined,
        doctor:doctorID,
        transactionId:transactionId,
        totalFee:totalFee,
        referenceHealhtHubID:referenceHealhtHubID??undefined
    })

    appointmentID=appointment._id
    const applyForAppointment=await ApplyForAppointment.create({
        date:dateValue,
        time:timeValue,
        doctorID,
        appointmentID:appointmentID,
        patientDetails:{
            fullName,
            dateOfBirth,
            age,
            gender,
            height,
            weight
        },
        status:'Unpayed'
    })
    applyAppointmentID=applyForAppointment._id
    
    const data = {
        total_amount: totalFee,
        currency: 'BDT',
        tran_id: transactionId, // use unique tran_id for each api call
        success_url: `${process.env.API_BASE_URL}/payment/success?applyAppointmentID=${applyAppointmentID}&doctorID=${doctorID}&scheduleID=${scheduleID}&slotID=${slotID}&transactionId=${transactionId}`,
        fail_url: `${process.env.API_BASE_URL}/payment/fail?applyAppointmentID=${applyAppointmentID}&doctorID=${doctorID}&patientID=${patientID}&appointmentID=${appointmentID}&referenceHealhtHubID=${referenceHealhtHubID}`,
        cancel_url: `${process.env.API_BASE_URL}/payment/cancel?applyAppointmentID=${applyAppointmentID}&doctorID=${doctorID}&patientID=${patientID}&appointmentID=${appointmentID}&referenceHealhtHubID=${referenceHealhtHubID}`,
        ipn_url: `${process.env.API_BASE_URL}/ipn`,
        shipping_method: 'Courier',
        product_name: 'Computer.',
        product_category: 'Electronic',
        product_profile: 'general',
        cus_name: 'Customer Name',
        cus_email: 'customer@example.com',
        cus_add1: 'Dhaka',
        cus_add2: 'Dhaka',
        cus_city: 'Dhaka',
        cus_state: 'Dhaka',
        cus_postcode: '1000',
        cus_country: 'Bangladesh',
        cus_phone: '01711111111',
        cus_fax: '01711111111',
        emi_option: 0,
        ship_name: 'Customer Name',
        ship_add1: 'Dhaka',
        ship_add2: 'Dhaka',
        ship_city: 'Dhaka',
        ship_state: 'Dhaka',
        ship_postcode: 1000,
        ship_country: 'Bangladesh',
    };
    
    const sslcz = new SSLCommerzPayment(storeId,storePassword,is_live)
    sslcz.init(data).then(apiResponse => {
        let GatewayPageURL = apiResponse.GatewayPageURL
        res.status(200).json(GatewayPageURL)
    });
    
    await Doctor.findByIdAndUpdate(doctorID,{
        $push:{applyForAppointments:applyAppointmentID}
    },)

    if(patientID){
        await Patient.findByIdAndUpdate(patientID,{
            $push:{appointments:appointmentID}
        })
    }
    if(referenceHealhtHubID && req?.user?.role=='healthHub'){
        await HealthHub.findByIdAndUpdate(referenceHealhtHubID,{
            $push:{appointments:appointmentID}
        })
    }


})

router.post('/payment/success',async(req,res)=>{
    const { applyAppointmentID, doctorID, scheduleID, slotID, transactionId } = req.query;
    
    await ApplyForAppointment.findByIdAndUpdate(applyAppointmentID,{
        $set:{status:'Payed'}
    },{new:true})
   await Doctor.updateOne(
        { 
          _id: doctorID, 
          "schedule._id":scheduleID,
          "schedule.slots._id":slotID
        },
        {
          $set: {
            "schedule.$[schedule].slots.$[slot].status": "booked",
          }
        },
        {
            arrayFilters: [{ "slot._id": slotID},{"schedule._id":scheduleID}],
          }
      );
    res.redirect(`${process.env.FRONT_END_BASE_URL}/success/${transactionId}`)
})

router.post('/payment/cancel',async(req,res)=>{
    const {patientID,doctorID,appointmentID,applyAppointmentID,referenceHealhtHubID}=req.query

    await ApplyForAppointment.findByIdAndDelete(applyAppointmentID)

    await Doctor.findByIdAndUpdate(doctorID,{
        $pull:{applyForAppointments:applyAppointmentID}
    },)

    await Appointment.findByIdAndDelete(appointmentID)

    if(patientID){
        await Patient.findByIdAndUpdate(patientID,{
            $pull:{appointments:appointmentID}
        })
    }

    if(referenceHealhtHubID){
        await HealthHub.findByIdAndDelete(referenceHealhtHubID,{
            $pull:{appointments:appointmentID}
        })
    }
    res.redirect(`${process.env.FRONT_END_BASE_URL}/cancel`)
})

router.post('/payment/fail',async(req,res)=>{
     const {patientID,doctorID,appointmentID,applyAppointmentID,referenceHealhtHubID}=req.query

    await ApplyForAppointment.findByIdAndDelete(applyAppointmentID)

    await Doctor.findByIdAndUpdate(doctorID,{
        $pull:{applyForAppointments:applyAppointmentID}
    },)

    await Appointment.findByIdAndDelete(appointmentID)

    if(patientID){
        await Patient.findByIdAndUpdate(patientID,{
            $pull:{appointments:appointmentID}
        })
    }

    if(referenceHealhtHubID){
        await HealthHub.findByIdAndDelete(referenceHealhtHubID,{
            $pull:{appointments:appointmentID}
        })
    }
    res.redirect(`${process.env.FRONT_END_BASE_URL}/fail`)
})

router.post('/api/freeAppointments',authenticate,authorize(['patient','healthHub']),async(req,res,next)=>{

    const {patientID='',doctorID,scheduleID,slotID,timeValue,dateValue,age,dateOfBirth,fullName,gender,height,totalFee,weight,referenceHealhtHubID=''}=req.body

    if(!doctorID || !scheduleID || !slotID || !timeValue || !dateValue || !age || !dateOfBirth || !fullName || !gender || !height || !weight){

       return res.status(400).json({message:'Invalid Data! All Filled must be required.'})
    }

    try{
        let applyAppointmentID=null;
        let appointmentID=null;
        const transactionId =uuidv4()

        const appointment= await Appointment.create({
            date:dateValue,
            time:timeValue,
            googleMeetLink:"",
            patientDetails:{
                fullName,
                dateOfBirth,
                age,
                gender,
                height,
                weight
            },
            patient:patientID ??undefined,
            doctor:doctorID,
            transactionId:transactionId,
            totalFee:totalFee,
            referenceHealhtHubID:referenceHealhtHubID??undefined
        })

        appointmentID=appointment._id
        const applyForAppointment=await ApplyForAppointment.create({
            date:dateValue,
            time:timeValue,
            doctorID,
            appointmentID:appointmentID,
            patientDetails:{
                fullName,
                dateOfBirth,
                age,
                gender,
                height,
                weight
            },
            status:'free'
        })
        applyAppointmentID=applyForAppointment._id

    
   await Doctor.findByIdAndUpdate(doctorID,{
        $push:{applyForAppointments:applyAppointmentID}
    },)

    if(patientID){
        await Patient.findByIdAndUpdate(patientID,{
            $push:{appointments:appointmentID}
        })
    }
    if(referenceHealhtHubID && req?.user?.role=='healthHub'){
        await HealthHub.findByIdAndUpdate(referenceHealhtHubID,{
            $push:{appointments:appointmentID}
        })
    }

    await Doctor.updateOne(
        { 
          _id: doctorID, 
          "schedule._id":scheduleID,
          "schedule.slots._id":slotID
        },
        {
          $set: {
            "schedule.$[schedule].slots.$[slot].status": "booked",
          }
        },
        {
            arrayFilters: [{ "slot._id": slotID},{"schedule._id":scheduleID}],
          }
      );
    res.status(200).json({message:"successfully applied for free appointment",freeAppointmentId:appointmentID})

    }catch(e){
        next(e)
    }
})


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
    const promoCode=await PromoCode.findOne({code}).populate('creatorId')
    if(!promoCode){
        return res.status(400).json({valid:false,message:"Invalid promo code"})
    }

    if(user?.role==='patient'){
        console.log(promoCode)
        const response={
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


/**Blog */
router.post('/api/blogs',authenticate,authorize(['admin']),upload.single('image'),async(req,res)=>{
    const localFilePath=req.file?.path
    const cloudinaryResponse=await uploadOnCloudinary(localFilePath)
    const imageUrl=cloudinaryResponse.url
    const payload={
        ...req.body,
        image:imageUrl
    }
    
    try{
        const blog=new Blog(payload)
        await blog.save()
        res.status(201).json({message:'created successfully'})
    }catch(e){
        res.status(400).json({error:e.message})
    }
})

router.get('/api/blogs',async(req,res,next)=>{
    try {
        const blogs = await Blog.find().sort({ createdAt: -1 });
        res.status(200).json(blogs);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
})

router.get('/api/blogs/:id',async(req,res,next)=>{
    const {id}=req.params
    try {
        const blog = await Blog.findById(id);
        if (!blog) return res.status(404).json({ message: 'Blog not found' });
        res.status(200).json(blog);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
})

router.patch('/api/blogs/:id',authenticate,authorize(['admin']),upload.single('image'),async(req,res)=>{
    const {id}=req.params
    const blog=await Blog.findById(id)
    if(!blog){
        res.status(400).json({message:'blog not found'})
    }
    const localFilePath=req.file?.path
    const cloudinaryResponse=await uploadOnCloudinary(localFilePath)
    const imageUrl=cloudinaryResponse?.url
    const payload={
        ...req.body,
        image:imageUrl
    }
    Object.keys(payload).forEach((key)=>{
        blog[key]=payload[key] ?? blog[key]
    })

    await blog.save()
    res.status(200).json({message:'updated successfully'})
})

router.delete('/api/blogs/:id',authenticate,authorize(['admin']),async(req,res,next)=>{
    const {id}=req.params
    try {
        const deletedBlog = await Blog.findByIdAndDelete(id);
        if (!deletedBlog) return res.status(404).json({ message: 'Blog not found' });
        res.status(200).json({ message: 'Blog deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
})


/**Health Hub */
router.get('/api/healthHub',async(req,res,next)=>{
    try {
        const healthHub = await HealthHub.find().sort({ createdAt: -1 });
        
        res.status(200).json(healthHub);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
})

router.get('/api/healthHub/:id',authenticate,authorize(['healthHub']),async(req,res,next)=>{
    const {id}=req.params
    try {
        const healthHub = await HealthHub.findById(id).populate({
            path: 'appointments',
            populate: [
                {path: 'testRecommendation'},
                {path:'patient'},
                {path:'doctor'},
                {path:'prescription',
                    populate:'medicinInstructions'
                }
            ]
        });
        if (!healthHub) return res.status(404).json({ message: 'Health hub not found' });
        res.status(200).json(healthHub);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
})

router.patch('/api/healthHub/:id',authenticate,authorize(['healthHub']),upload.fields([{ name: "profile" }, { name: "signature" }]),async(req,res)=>{
    
    const {
        nid,
        pharmacyName,
        phanmacyReg,
        country,
        division,
        district,
        upazila,
        category,
        description,
        pharmacyImage,
        phone,
        facilities,
        status,
        service,
        number
    }=req.body
    
    const {id}=req.params
    const healthHub=await HealthHub.findById(id)
    if(!healthHub){
        res.status(400).json({message:'HealthHub not found'})
    }

    const existingNid=await HealthHub.findOne({nid: req.body.nid})
    if(existingNid){
        return res.status(400).json({ error: "NID already exists" });
    }

    const existingphanmacyReg=await HealthHub.findOne({phanmacyReg: req.body.phanmacyReg})
    if(existingphanmacyReg){
        return res.status(400).json({ error: "phanmacyReg already exists" });
    }
    
    const profileLocalFilePath=req?.files?.profile&&req?.files?.profile[0].path;
    const signatureLocalFilePath=req?.files?.signature&&req.files.signature[0].path;
            
    const cloudinaryResponseProfile=await uploadOnCloudinary(profileLocalFilePath)
    const profileUrl=cloudinaryResponseProfile?.url

    const cloudinaryResponseSignature=await uploadOnCloudinary(signatureLocalFilePath)
    const signatureUrl=cloudinaryResponseSignature?.url
    const payload={
        nid:nid || null,
        pharmacyName:pharmacyName || null,
        phanmacyReg:phanmacyReg || null,
        country:country || null,
        division:division || null,
        district:district || null,
        upazila:upazila || null,
        category:category || null,
        description:description || null,
        pharmacyImage:pharmacyImage || null,
        phone:phone || null,
        status:status || null,
        facilities:facilities || null,
        profile:profileUrl || null,
        pharmacyImage:signatureUrl || null
    }

    Object.keys(payload).forEach((key)=>{
        healthHub[key]=payload[key] ?? healthHub[key]
    })
    healthHub.payment.service=service || healthHub.payment.service
    healthHub.payment.number=number || healthHub.payment.number
    await healthHub.save()
    res.status(200).json({message:'updated successfully'})
})

router.get('/api/healthHub/:id/refAppointments',authenticate,authorize(['healthHub']),async (req, res, next) => {
    const { id } = req.params;
    try {
      const healthHub = await HealthHub.findOne({ _id: id });
      const healthHubAppointments = healthHub?.appointments || [];;
  
      const allAppointments = await Appointment.find()
        .sort('-createdAt')
        .populate('patient')
        .populate('doctor');

      const updatedAppointments = allAppointments.filter(appointment => {
        // This checks if the appointment ID is not in healthHubAppointments
        return !healthHubAppointments.some(healthHubAppointmentId =>
          healthHubAppointmentId.equals(appointment._id)
        );
      });
  

      const refAppointment = updatedAppointments.reduce((acc, cur) => {
        if (cur.referenceHealhtHubID == id) {
          acc.push(cur);
        }
        return acc;
      }, []);
  
      
      res.status(200).json(refAppointment);
  
    } catch (e) {
      next(e);
    }
  });
  
router.get('/api/allRefAppointments',authenticate,authorize(['admin']),async (req, res) => {
    try {
      const appointments = await Appointment.find({ referenceHealhtHubID: { $exists: true, $ne: null } }).sort('-createdAt').populate('referenceHealhtHubID')

      res.status(200).json(appointments);
    } catch (error) {
      console.error('Error fetching reference appointments:', error);
      res.status(500).json({ message: 'Server error' });
    }
  });


export default router
