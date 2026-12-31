// @ts-nocheck -- old code, typed when its feature is moved
import mongoose from 'mongoose';
import Patient from './Patient';
import Prescription from './Prescription';
const {Schema,model}=mongoose

const medicalRecordSchema=new Schema({
    medicalRecord:
        {
            type:Schema.Types.ObjectId,
            ref:'Appointment'
        }
})
const MedicalRecord=model('MedicalRecord',medicalRecordSchema)
export default MedicalRecord;