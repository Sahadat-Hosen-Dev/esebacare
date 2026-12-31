import Appointment from "@src/model/Appointment";

const create = (payload: Record<string, unknown>) => Appointment.create(payload);

const removeById = async (id: unknown) => {
  await Appointment.findByIdAndDelete(id);
};

const appointmentService = { create, removeById };

export default appointmentService;
