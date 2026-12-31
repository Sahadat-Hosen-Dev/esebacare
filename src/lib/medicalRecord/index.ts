import MedicalRecord from "@src/model/MedicalRecord";

const populate = {
  path: "medicalRecord",
  populate: [
    { path: "patient" },
    { path: "doctor" },
    { path: "testRecommendation" },
    { path: "prescription", populate: "medicinInstructions" },
  ],
};

const create = (appointmentId: unknown) => MedicalRecord.create({ medicalRecord: appointmentId });

const findAllItems = () => MedicalRecord.find().populate(populate);

const medicalRecordService = { create, findAllItems };

export default medicalRecordService;
