// @ts-nocheck -- old code, typed when its feature is moved
import mongoose from 'mongoose';
const {Schema,model}=mongoose;

const medicinInstruction=new Schema({
    medicinName:String,
    dosage:String,
    frequency:String,
    duration:String
})
const MedicinInstruction=model('MedicinInstruction',medicinInstruction)
export default MedicinInstruction;