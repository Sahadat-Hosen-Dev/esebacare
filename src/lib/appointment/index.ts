import Appointment from "@src/model/Appointment";

const create = (payload: Record<string, unknown>) => Appointment.create(payload);

const removeById = async (id: unknown) => {
  await Appointment.findByIdAndDelete(id);
};

const findByTransactionId = (transactionId: string) => Appointment.findOne({ transactionId });

const appointmentService = {
  create,
  removeById,
  findByTransactionId,
};

export default appointmentService;
