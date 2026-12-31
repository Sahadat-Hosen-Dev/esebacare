import ApplyForAppointment from "@src/model/ApplyForAppointment";

const create = (payload: Record<string, unknown>) => ApplyForAppointment.create(payload);

const setStatus = async (id: unknown, status: string) => {
  await ApplyForAppointment.findByIdAndUpdate(id, { $set: { status } });
};

const removeById = async (id: unknown) => {
  await ApplyForAppointment.findByIdAndDelete(id);
};

const applyForAppointmentService = { create, setStatus, removeById };

export default applyForAppointmentService;
