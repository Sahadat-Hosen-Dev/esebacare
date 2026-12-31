import { RequestHandler, Router } from "express";
import applyForAppointmentControllers from "@src/api/v1/applyForAppointment";
import authenticate from "@src/middleware/authenticate";
import authorize from "@src/middleware/authorize";
import validate from "@src/middleware/validate";
import sharedValidations from "@src/validations/shared";

const router = Router();

router.delete(
  "/api/applyForAppointments/:id",
  authenticate,
  authorize(["doctor"]),
  validate(sharedValidations.pathSchema, "params"),
  applyForAppointmentControllers.removeItem as unknown as RequestHandler,
);

export default router;
