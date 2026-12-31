import { randomUUID } from "crypto";
import { initPayment as openGateway } from "@src/infra/sslcommerz";
import appointmentService from "@src/lib/appointment";
import applyForAppointmentService from "@src/lib/applyForAppointment";
import doctorService from "@src/lib/doctor";
import healthHubService from "@src/lib/healthHub";
import patientService from "@src/lib/patient";
import { AuthUser } from "@src/types/auth";
import { IBookingInput, IInitPaymentInput, ISlot } from "@src/types/payment";
import { gatewayData } from "./gatewayData";

type Booking = IBookingInput & { user: AuthUser };

const createBooking = async (input: Booking, status: string) => {
  const { patientID, doctorID, referenceHealhtHubID, timeValue, dateValue, totalFee } = input;
  const patientDetails = {
    fullName: input.fullName,
    dateOfBirth: input.dateOfBirth,
    age: input.age,
    gender: input.gender,
    height: input.height,
    weight: input.weight,
  };
  const transactionId = randomUUID();

  const appointment = await appointmentService.create({
    date: dateValue,
    time: timeValue,
    googleMeetLink: "",
    patientDetails,
    patient: patientID ?? undefined,
    doctor: doctorID,
    transactionId,
    totalFee,
    referenceHealhtHubID: referenceHealhtHubID ?? undefined,
  });
  const request = await applyForAppointmentService.create({
    date: dateValue,
    time: timeValue,
    doctorID,
    appointmentID: appointment._id,
    patientDetails,
    status,
  });

  await doctorService.addRequest(doctorID, request._id);
  if (patientID) await patientService.addAppointment(patientID, appointment._id);
  if (referenceHealhtHubID && input.user.role === "healthHub") {
    await healthHubService.addAppointment(referenceHealhtHubID, appointment._id);
  }

  return { appointmentId: appointment._id, requestId: request._id, transactionId };
};

const initPayment = async (input: IInitPaymentInput & { user: AuthUser }) => {
  const booking = await createBooking(input, "Unpayed");
  const response = await openGateway(gatewayData(input, booking));
  return response.GatewayPageURL;
};

const bookFree = async (input: Booking) => {
  const { appointmentId } = await createBooking(input, "free");
  await doctorService.bookSlot(input as unknown as ISlot);
  return appointmentId;
};

const confirm = async ({ applyAppointmentID, ...slot }: ISlot & { applyAppointmentID: string }) => {
  await applyForAppointmentService.setStatus(applyAppointmentID, "Payed");
  await doctorService.bookSlot(slot);
};

const discard = async (query: Record<string, string>) => {
  const { patientID, doctorID, appointmentID, applyAppointmentID, referenceHealhtHubID } = query;

  await applyForAppointmentService.removeById(applyAppointmentID);
  await doctorService.removeRequest(doctorID, applyAppointmentID);
  await appointmentService.removeById(appointmentID);
  if (patientID) await patientService.removeAppointment(patientID, appointmentID);
  // The old code deleted the health hub here; only the appointment is taken off its list
  if (referenceHealhtHubID) await healthHubService.removeAppointment(referenceHealhtHubID, appointmentID);
};

const paymentService = { initPayment, bookFree, confirm, discard };

export default paymentService;
