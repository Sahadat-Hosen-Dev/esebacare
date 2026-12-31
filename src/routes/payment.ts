import { RequestHandler, Router } from "express";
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

router.post("/payment/success", paymentControllers.success);
router.post("/payment/fail", paymentControllers.fail);
router.post("/payment/cancel", paymentControllers.cancel);

export default router;
