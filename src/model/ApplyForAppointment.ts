import { Schema, model } from "mongoose";
import { IApplyForAppointment } from "@src/types/appointment";

const applyForAppointmentSchema=new Schema<IApplyForAppointment>({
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
const ApplyForAppointment=model<IApplyForAppointment>('ApplyForAppointment',applyForAppointmentSchema)
export default ApplyForAppointment;