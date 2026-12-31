// @ts-nocheck -- old code, typed when its feature is moved
import mongoose from 'mongoose';
import Patient from './Patient';
const {Schema,model}=mongoose;

const applyForAppointmentSchema=new Schema({
    date:Date,
    time:String,
    doctorID:String,
    appointmentID:String,
    patientDetails:{
        fullName:String,
        dateOfBirth:Date,
        age:Number,
        gender:String,
        height:Number,
        weight:Number
    },
    status:{
        type:String,
        default:'Unpayed'
    }
})
const ApplyForAppointment=model('ApplyForAppointment',applyForAppointmentSchema)
export default ApplyForAppointment;