import Patient from "@src/model/Patient";

const createProfile = async (userId: string) => {
  await Patient.create({ _id: userId, image: "" });
};

const removeProfiles = async (ids: unknown[]) => {
  await Patient.deleteMany({ _id: { $in: ids } });
};

const addAppointment = async (id: unknown, appointmentId: unknown) => {
  await Patient.findByIdAndUpdate(id, { $push: { appointments: appointmentId } });
};

const removeAppointment = async (id: unknown, appointmentId: unknown) => {
  await Patient.findByIdAndUpdate(id, { $pull: { appointments: appointmentId } });
};

const setPromoCode = async (id: unknown, appliedPromoCode: string) => {
  await Patient.findByIdAndUpdate(id, { $set: { appliedPromoCode } });
};

const findPromoCode = async (id: unknown): Promise<string | undefined> =>
  (await Patient.findById(id))?.appliedPromoCode ?? undefined;

const patientService = {
  createProfile,
  removeProfiles,
  addAppointment,
  removeAppointment,
  setPromoCode,
  findPromoCode,
};

export default patientService;
