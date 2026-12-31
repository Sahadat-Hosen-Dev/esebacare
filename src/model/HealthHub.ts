// @ts-nocheck -- old code, typed when its feature is moved
import mongoose from 'mongoose';
const {Schema,model}=mongoose;

const healthHubSchema= new Schema({
      _id:String,
      profile:{
        type: String,
      },
      nid:{
        type: String,
      },
      pharmacyName: {
        type: String,
      },
      phanmacyReg: {
        type: String,
      },
      country: {
        type: String,
      },
      division: {
        type: String,
      },
      district: {
        type: String,
      },
      upazila: {
        type: String,
      },
      category: {
        type: String,
      },
      description: {
        type: String,
        default:''
      },
      pharmacyImage: {
        type: String,
      },
      payment: {
        service: {
          type: String,
          enum: ['bKash', 'Nagad', 'Rocket', 'Bank'],
        },
        number: {
          type: String,
        },
      },
      phone: {
        type: String,
      },
      status: {
        type: String,
        enum: ['pending', 'approved', 'disabled', 'suspended'],
        default: 'pending',
      },
      facilities:{
        type: String,
        default:''
      },
      appointments:[
        {
            type:Schema.Types.ObjectId,
            ref:'Appointment'
        }
    ]
},{timestamps:true})

const HealthHub=mongoose.model('HealthHub',healthHubSchema)
export default HealthHub;