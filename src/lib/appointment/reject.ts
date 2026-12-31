import appointmentService from "@src/lib/appointment";
import applyForAppointmentService from "@src/lib/applyForAppointment";
import doctorService from "@src/lib/doctor";
import { AuthUser } from "@src/types/auth";
import error from "@src/utils/error";

/** The doctor turns a request down: the appointment is kept as cancelled. */
const reject = async ({ id, user }: { id: string; user: AuthUser }) => {
  const request = await applyForAppointmentService.findById(id);
  if (!request) throw error(404, "Not Found", "Request not found");
  if (request.doctorID !== String(user._id)) throw error(403, "Forbidden", "Permission Denied");

  await applyForAppointmentService.removeById(id);
  await appointmentService.cancel(request.appointmentID!);
  await doctorService.addAppointment(request.doctorID!, request.appointmentID!);
  await doctorService.removeRequest(request.doctorID!, request._id);
};

export default reject;
