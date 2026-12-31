// @ts-nocheck -- old code, typed when its feature is moved
import mongoose from 'mongoose';
const {Schema,model}=mongoose

const patientSchema=new Schema({
    // patientID:String,
    _id:String,
    profile:{
        firstName:String,
        lastName:String,
        phone:Number,
        address:String,
        dateOfBirth:String,
        gender:String,
        blood:String,
        age:Number,
        height:Number,
        weight:Number
    },
    appointments:[
        {
            type:Schema.Types.ObjectId,
            ref:'Appointment'
        }
    ],
    image:String || ""
})

const Patient=model('Patient',patientSchema);
export default Patient;