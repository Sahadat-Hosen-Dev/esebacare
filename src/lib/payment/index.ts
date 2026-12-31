import { randomUUID } from "crypto";
import logger from "@src/infra/logger";
import { initPayment as openGateway, validatePayment } from "@src/infra/sslcommerz";
import appointmentService from "@src/lib/appointment";
import applyForAppointmentService from "@src/lib/applyForAppointment";
import doctorService from "@src/lib/doctor";
import healthHubService from "@src/lib/healthHub";
import patientService from "@src/lib/patient";
import promoCodeService from "@src/lib/promoCode";
import userService from "@src/lib/user";
import { AuthUser } from "@src/types/auth";
import { IBookingInput, IInitPaymentInput, IIpn, ISuccessCallback, ITransaction } from "@src/types/payment";
import error from "@src/utils/error";
import { gatewayData } from "./gatewayData";

type Booking = IBookingInput & { user: AuthUser };

interface Price {
  totalFee: number;
  /** Health hub that gets the referral */
  hubId?: string;
}

/** The fee comes from the doctor. `claimedFee` only says whether the browser applied the discount. */
const priceFor = async (input: Booking, claimedFee: number): Promise<Price> => {
  const fee = await doctorService.findAvailableSlotFee(input);
  if (fee === null) throw error(400, "Bad Request", "This slot is not available");

  const userId = String(input.user._id);
  if (input.user.role === "healthHub") return { totalFee: fee, hubId: userId };

  const code = await patientService.findPromoCode(userId);
  const promo = code ? await promoCodeService.findByCode(code) : null;
  if (!promo) return { totalFee: fee };

  const percent = Math.min(Math.max(promo.percentage ?? 0, 0), 100);
  const discounted = fee - (fee * percent) / 100;
  if (Math.abs(claimedFee - discounted) >= 0.01) return { totalFee: fee };

  const owner = promo.creatorId ? await userService.findById(String(promo.creatorId)) : null;
  return { totalFee: discounted, hubId: owner?.role === "healthHub" ? String(owner._id) : undefined };
};

const createBooking = async (input: Booking, { totalFee, hubId }: Price, status: string) => {
  const { doctorID, scheduleID, slotID, timeValue, dateValue, user } = input;
  const patientID = user.role === "patient" ? String(user._id) : undefined;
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
    patient: patientID,
    doctor: doctorID,
    transactionId,
    scheduleID,
    slotID,
    totalFee,
    referenceHealhtHubID: hubId,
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
  if (hubId && user.role === "healthHub") await healthHubService.addAppointment(hubId, appointment._id);

  return { appointmentId: appointment._id, transactionId };
};

/** Remove a booking that was never paid. Paid, free and already accepted ones are kept. */
const discard = async ({ tran_id }: ITransaction) => {
  const appointment = await appointmentService.findByTransactionId(tran_id);
  if (!appointment) return;
  const request = await applyForAppointmentService.findByAppointmentId(appointment._id);
  if (request?.status !== "Unpayed") return;

  const { _id, doctor, patient, referenceHealhtHubID } = appointment;
  await applyForAppointmentService.removeById(request._id);
  await doctorService.removeRequest(String(doctor), request._id);
  await appointmentService.removeById(_id);
  if (patient) await patientService.removeAppointment(String(patient), _id);
  if (referenceHealhtHubID) await healthHubService.removeAppointment(String(referenceHealhtHubID), _id);
};

const initPayment = async (input: IInitPaymentInput & { user: AuthUser }) => {
  const price = await priceFor(input, Number(input.totalFee));
  if (price.totalFee <= 0) {
    throw error(400, "Bad Request", "Nothing to pay. Use the free appointment button");
  }
  const { transactionId } = await createBooking(input, price, "Unpayed");

  try {
    const response = await openGateway(gatewayData(price.totalFee, transactionId));
    if (response?.GatewayPageURL) return response.GatewayPageURL;
    logger.error("SSLCommerz did not return a payment page", { response });
  } catch (e) {
    logger.error("SSLCommerz request failed", e);
  }

  await discard({ tran_id: transactionId });
  throw error(502, "Bad Gateway", "Could not start the payment. Please try again");
};

const bookFree = async (input: Booking) => {
  const price = await priceFor(input, 0);
  if (price.totalFee !== 0) {
    throw error(400, "Bad Request", "This booking is not free. Apply the promo code again");
  }
  const { appointmentId } = await createBooking(input, price, "free");
  await doctorService.bookSlot(input);
  return appointmentId;
};

/** Mark a booking paid after SSLCommerz confirms it. Safe to call again. */
const confirm = async ({ tran_id, val_id }: ISuccessCallback): Promise<boolean> => {
  const appointment = await appointmentService.findByTransactionId(tran_id);
  if (!appointment) return false;
  const request = await applyForAppointmentService.findByAppointmentId(appointment._id);
  if (request?.status === "Payed") return true;

  const payment = await validatePayment(val_id);
  if (!payment?.status) {
    throw error(502, "Bad Gateway", "Could not confirm the payment yet. Please contact support");
  }

  const paid =
    ["VALID", "VALIDATED"].includes(payment.status) &&
    payment.tran_id === tran_id &&
    (payment.currency_type ?? payment.currency) === "BDT" &&
    Math.abs(Number(payment.currency_amount ?? payment.amount) - (appointment.totalFee ?? NaN)) < 0.01;
  if (!paid) {
    logger.warn("Payment not accepted", { tran_id, status: payment.status });
    return false;
  }

  if (request) await applyForAppointmentService.setStatus(request._id, "Payed");
  const { doctor, scheduleID, slotID } = appointment;
  if (scheduleID && slotID) {
    await doctorService.bookSlot({ doctorID: String(doctor), scheduleID, slotID });
  }
  return true;
};

const handleIpn = async ({ tran_id, val_id, status }: IIpn) => {
  if (val_id && (status === "VALID" || status === "VALIDATED")) await confirm({ tran_id, val_id });
};

const paymentService = { initPayment, bookFree, confirm, discard, handleIpn };

export default paymentService;
