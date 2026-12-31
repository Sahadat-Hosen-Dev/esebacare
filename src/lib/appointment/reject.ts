import applyForAppointmentService from "@src/lib/applyForAppointment";
import doctorService from "@src/lib/doctor";
import appointmentService from "@src/lib/appointment";

/** The doctor turns a request down: the appointment is kept as cancelled. */
const reject = async (id: string) => {
  const request = await applyForAppointmentService.findById(id);
  await applyForAppointmentService.removeById(id);
  await appointmentService.cancel(request!.appointmentID);
  await doctorService.addAppointment(request!.doctorID, request!.appointmentID);
  await doctorService.removeRequest(request!.doctorID, request!._id);
};

export default reject;
