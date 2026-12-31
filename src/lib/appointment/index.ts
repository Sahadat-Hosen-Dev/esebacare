import Appointment from "@src/model/Appointment";

const create = (payload: Record<string, unknown>) => Appointment.create(payload);

const exists = async (id: string) => Boolean(await Appointment.exists({ _id: id }));

const findIdsByParticipant = async (role: "patient" | "doctor", userId: string) =>
  (await Appointment.find({ [role]: userId }, "_id")).map((appointment) => appointment._id);

const removeById = async (id: unknown) => {
  await Appointment.findByIdAndDelete(id);
};

const findByTransactionId = (transactionId: string) => Appointment.findOne({ transactionId });

const appointmentService = {
  exists,
  findIdsByParticipant,
  create,
  removeById,
  findByTransactionId,
};

export default appointmentService;
