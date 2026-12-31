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

const patientService = {
  createProfile,
  removeProfiles,
  addAppointment,
  removeAppointment,
};

export default patientService;
