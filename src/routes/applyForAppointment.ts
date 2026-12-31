import { RequestHandler, Router } from "express";
import applyForAppointmentControllers from "@src/api/v1/applyForAppointment";
import authenticate from "@src/middleware/authenticate";
import authorize from "@src/middleware/authorize";

const router = Router();

router.delete(
  "/api/applyForAppointments/:id",
  authenticate,
  authorize(["doctor"]),
  applyForAppointmentControllers.removeItem as unknown as RequestHandler,
);

export default router;
