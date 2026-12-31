import Patient from "@src/model/Patient";

const createProfile = async (userId: string) => {
  await Patient.create({ _id: userId, image: "" });
};

const removeProfiles = async (ids: unknown[]) => {
  await Patient.deleteMany({ _id: { $in: ids } });
};

const patientService = { createProfile, removeProfiles };

export default patientService;
