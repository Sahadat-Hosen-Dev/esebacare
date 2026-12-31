import appointmentService from "@src/lib/appointment";
import medicalRecordService from "@src/lib/medicalRecord";

/** Delete for good; the medical record keeps a trace. */
const remove = async (id: string) => {
  if (await appointmentService.removeById(id)) await medicalRecordService.archive(id);
};

export default remove;
