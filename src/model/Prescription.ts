import { Schema, model } from "mongoose";
import { IPrescription } from "@src/types/prescription";

const prescriptionSchema = new Schema<IPrescription>(
  {
    ref: {
      type: String,
      default: "",
    },
    problem: {
      type: String,
      default: "",
    },
    temperature: {
      type: String,
      default: "",
    },
    blood_presure: {
      type: String,
      default: "",
    },
    palse:{
      type:String,
      default:""
    },
    r_r: {
      type: String,
      default: "",
    },
    lungs: {
      type: String,
      default: "",
    },
    others:{
      type:String,
      default:""
    },
    comments: {
      type: String,
      default: "",
    },
    advice: {
      type: String,
      default: "",
    },
    followUp:{
      type:String,
      default:""
    },
    medicinInstructions: [
      {
        type: Schema.Types.ObjectId,
        ref: "MedicinInstruction",
      },
    ],
  },
  { timestamps: true }
);

prescriptionSchema.pre("save", function (next) {
    if (!this.ref) {
      this.ref = this._id.toString().slice(0, 5);
    }
    next();
  });


const Prescription = model<IPrescription>("Prescription", prescriptionSchema);
export default Prescription;
