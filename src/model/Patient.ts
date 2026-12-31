import { Schema, model } from "mongoose";
import { IPatient } from "@src/types/patient";

const patientSchema = new Schema<IPatient>({
  _id: String,
  profile: {
    firstName: String,
    lastName: String,
    phone: Number,
    address: String,
    dateOfBirth: String,
    gender: String,
    blood: String,
    age: Number,
    height: Number,
    weight: Number,
  },
  appointments: [{ type: Schema.Types.ObjectId, ref: "Appointment" }],
  image: String,
  appliedPromoCode: String,
});

const Patient = model<IPatient>("Patient", patientSchema);

export default Patient;
