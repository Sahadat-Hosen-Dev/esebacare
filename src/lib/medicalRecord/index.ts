import appointmentService from "@src/lib/appointment";
import MedicalRecord from "@src/model/MedicalRecord";
import { AuthUser } from "@src/types/auth";
import { IMedicalRecordInput } from "@src/types/medicalRecord";
import error from "@src/utils/error";
import { Id } from "@src/types/common";

const populate = {
  path: "medicalRecord",
  populate: [
    { path: "patient" },
    { path: "doctor" },
    { path: "testRecommendation" },
    { path: "prescription", populate: "medicinInstructions" },
  ],
};

/** Keep a record of an appointment that is being removed from someone's list. */
const archive = (appointmentId: Id) => MedicalRecord.create({ medicalRecord: appointmentId });

const create = async ({ appointmentID }: IMedicalRecordInput) => {
  if (!(await appointmentService.exists(appointmentID))) {
    throw error(404, "Not Found", "Appointment not found");
  }
  return archive(appointmentID);
};

/** Admins see every record; patients and doctors only those of their own appointments. */
const findAllItems = async ({ _id, role }: AuthUser) => {
  if (role === "admin") return MedicalRecord.find().populate(populate);
  if (role !== "patient" && role !== "doctor") throw error(403, "Forbidden", "Permission Denied");

  const ids = await appointmentService.findIdsByParticipant(role, String(_id));
  return MedicalRecord.find({ medicalRecord: { $in: ids } }).populate(populate);
};

const medicalRecordService = { archive, create, findAllItems };

export default medicalRecordService;
