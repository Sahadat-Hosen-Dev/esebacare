import { RequestHandler, Router } from "express";
import patientControllers from "@src/api/v1/patient";
import authenticate from "@src/middleware/authenticate";
import authorize from "@src/middleware/authorize";
import upload from "@src/middleware/upload";
import validate from "@src/middleware/validate";
import patientValidations from "@src/validations/patient";
import sharedValidations from "@src/validations/shared";

const router = Router();

router.get(
  "/api/patient/:id",
  authenticate,
  authorize(["patient"]),
  validate(sharedValidations.pathSchema, "params"),
  patientControllers.findItemById as unknown as RequestHandler,
);

router.patch(
  "/api/patient/:id",
  authenticate,
  authorize(["patient"]),
  validate(sharedValidations.pathSchema, "params"),
  validate(patientValidations.profileSchema),
  patientControllers.updateProfile as unknown as RequestHandler,
);

router.delete(
  "/api/patients/:id",
  authenticate,
  authorize(["patient"]),
  validate(sharedValidations.pathSchema, "params"),
  patientControllers.removeItem as unknown as RequestHandler,
);

router.patch(
  "/api/patientAppointment/:id",
  authenticate,
  authorize(["patient"]),
  validate(sharedValidations.pathSchema, "params"),
  validate(patientValidations.removeAppointmentSchema),
  patientControllers.removeAppointment as unknown as RequestHandler,
);

router.patch(
  "/api/patientImage/:id",
  authenticate,
  authorize(["patient"]),
  validate(sharedValidations.pathSchema, "params"),
  upload.single("image"),
  patientControllers.updateImage as unknown as RequestHandler,
);

export default router;
