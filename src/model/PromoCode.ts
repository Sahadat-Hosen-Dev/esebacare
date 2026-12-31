import { Schema, model } from "mongoose";
import { IPromoCode } from "@src/types/promoCode";

const promoCodeSchema=new Schema<IPromoCode>({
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
const PromoCode=model<IPromoCode>("PromoCode",promoCodeSchema)
export default PromoCode;
