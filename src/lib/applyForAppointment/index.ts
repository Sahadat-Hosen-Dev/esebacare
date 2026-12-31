import ApplyForAppointment from "@src/model/ApplyForAppointment";
import { Id } from "@src/types/common";

const create = (payload: Record<string, unknown>) => ApplyForAppointment.create(payload);

const setStatus = async (id: Id, status: string) => {
  await ApplyForAppointment.findByIdAndUpdate(id, { $set: { status } });
};

const removeById = async (id: Id) => {
  await ApplyForAppointment.findByIdAndDelete(id);
};

const findByAppointmentId = (appointmentID: Id) =>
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
