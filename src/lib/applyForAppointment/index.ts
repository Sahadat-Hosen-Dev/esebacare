import ApplyForAppointment from "@src/model/ApplyForAppointment";

const create = (payload: Record<string, unknown>) => ApplyForAppointment.create(payload);

const setStatus = async (id: unknown, status: string) => {
  await ApplyForAppointment.findByIdAndUpdate(id, { $set: { status } });
};

const removeById = async (id: unknown) => {
  await ApplyForAppointment.findByIdAndDelete(id);
};

const findByAppointmentId = (appointmentID: unknown) =>
  ApplyForAppointment.findOne({ appointmentID: String(appointmentID) });

const findById = (id: string) => ApplyForAppointment.findById(id);

const applyForAppointmentService = {
  findById,
  create,
  setStatus,
  removeById,
  findByAppointmentId,
};

export default applyForAppointmentService;
