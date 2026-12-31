import { RequestHandler, Router } from "express";
import appointmentControllers from "@src/api/v1/appointment";
import authenticate from "@src/middleware/authenticate";
import authorize from "@src/middleware/authorize";
import validate from "@src/middleware/validate";
import appointmentValidations from "@src/validations/appointment";
import sharedValidations from "@src/validations/shared";

const router = Router();

router.get(
  "/api/appointments",
  authenticate,
  authorize(["doctor", "healthHub", "admin", "patient"]),
  appointmentControllers.findAllItems as unknown as RequestHandler,
);

router.delete(
  "/api/appointments/:id",
  authenticate,
  authorize(["admin"]),
  validate(sharedValidations.pathSchema, "params"),
  appointmentControllers.removeItem as unknown as RequestHandler,
);

router.patch(
  "/api/appointments/:id",
  authenticate,
  authorize(["doctor"]),
  validate(sharedValidations.pathSchema, "params"),
  validate(appointmentValidations.confirmSchema),
  appointmentControllers.confirm as unknown as RequestHandler,
);

router.get(
  "/api/appointments/:id",
  authenticate,
  authorize(["patient", "healthHub", "doctor"]),
  validate(sharedValidations.pathSchema, "params"),
  appointmentControllers.findItemById as unknown as RequestHandler,
);

router.patch(
  "/api/appointments/status/:id",
  authenticate,
  authorize(["doctor"]),
  validate(sharedValidations.pathSchema, "params"),
  appointmentControllers.complete as unknown as RequestHandler,
);

router.patch(
  "/api/appointments/referredPayment/:id",
  authenticate,
  authorize(["admin"]),
  validate(sharedValidations.pathSchema, "params"),
  validate(appointmentValidations.referredPaymentSchema),
  appointmentControllers.updateReferredPayment as unknown as RequestHandler,
);

export default router;
