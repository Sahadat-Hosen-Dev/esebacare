// @ts-nocheck -- old code, typed when its feature is moved
import mongoose from "mongoose";
const {Schema,model}=mongoose

const promoCodeSchema=new Schema({
    creatorId:{
        type:Schema.Types.ObjectId,
        ref:'User'
    },
    code:{
        type:String,
        require:true,
        unique:true
    },
    percentage:{
        type:Number,
        require:true
    }
})
const PromoCode=model("PromoCode",promoCodeSchema)
export default PromoCode;
