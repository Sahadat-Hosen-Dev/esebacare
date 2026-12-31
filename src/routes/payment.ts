import express, { RequestHandler, Router } from "express";
import paymentControllers from "@src/api/v1/payment";
import authenticate from "@src/middleware/authenticate";
import authorize from "@src/middleware/authorize";
import validate from "@src/middleware/validate";
import paymentValidations from "@src/validations/payment";

const router = Router();

router.post(
  "/api/initApplyForPayment",
  authenticate,
  authorize(["patient", "healthHub"]),
  validate(paymentValidations.initPaymentSchema),
  paymentControllers.initPayment as unknown as RequestHandler,
);

router.post(
  "/api/freeAppointments",
  authenticate,
  authorize(["patient", "healthHub"]),
  validate(paymentValidations.freeBookingSchema),
  paymentControllers.bookFree as unknown as RequestHandler,
);

// SSLCommerz posts forms. These routes have no login: each one checks the transaction itself
const form = express.urlencoded({ extended: false });
const { successSchema, transactionSchema, ipnSchema } = paymentValidations;

router.post("/payment/success", form, validate(successSchema), paymentControllers.success);
router.post("/payment/fail", form, validate(transactionSchema), paymentControllers.fail);
router.post("/payment/cancel", form, validate(transactionSchema), paymentControllers.cancel);
router.post("/ipn", form, validate(ipnSchema), paymentControllers.ipn);

export default router;
