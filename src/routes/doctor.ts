import { RequestHandler, Router } from "express";
import doctorControllers from "@src/api/v1/doctor";
import authenticate from "@src/middleware/authenticate";
import authorize from "@src/middleware/authorize";
import upload from "@src/middleware/upload";
import validate from "@src/middleware/validate";
import doctorValidations from "@src/validations/doctor";
import sharedValidations from "@src/validations/shared";

const router = Router();

router.get(
  "/api/doctors",
  doctorControllers.findAllItems as unknown as RequestHandler,
);

router.get(
  "/api/doctors/requested",
  authenticate,
  authorize(["admin"]),
  doctorControllers.findRequested as unknown as RequestHandler,
);

router.get(
  "/api/doctors/:id",
  validate(sharedValidations.pathSchema, "params"),
  doctorControllers.findItemById as unknown as RequestHandler,
);

router.patch(
  "/api/doctors/:id",
  authenticate,
  authorize(["doctor", "admin"]),
  validate(sharedValidations.pathSchema, "params"),
  validate(doctorValidations.profileSchema),
  doctorControllers.updateProfile as unknown as RequestHandler,
);

router.delete(
  "/api/doctors/:id",
  authenticate,
  authorize(["doctor"]),
  validate(sharedValidations.pathSchema, "params"),
  doctorControllers.removeItem as unknown as RequestHandler,
);

router.patch(
  "/api/doctorSchedule/:id",
  authenticate,
  authorize(["doctor"]),
  validate(sharedValidations.pathSchema, "params"),
  validate(doctorValidations.scheduleSchema),
  doctorControllers.updateSchedule as unknown as RequestHandler,
);

router.patch(
  "/api/doctorScheduleSlotStatus",
  authenticate,
  authorize(["doctor"]),
  validate(doctorValidations.slotStatusSchema),
  doctorControllers.updateSlotStatus as unknown as RequestHandler,
);

router.patch(
  "/api/doctorScheduleStatus",
  authenticate,
  authorize(["doctor"]),
  validate(doctorValidations.scheduleStatusSchema),
  doctorControllers.updateScheduleStatus as unknown as RequestHandler,
);

router.patch(
  "/api/doctors/:id/schedule/:scheduleID",
  authenticate,
  authorize(["doctor"]),
  validate(doctorValidations.schedulePathSchema, "params"),
  doctorControllers.createSlot as unknown as RequestHandler,
);

router.delete(
  "/api/doctors/:id/schedule/:scheduleID/slot/:slotID",
  authenticate,
  authorize(["doctor"]),
  validate(doctorValidations.slotPathSchema, "params"),
  doctorControllers.removeSlot as unknown as RequestHandler,
);

router.patch(
  "/api/doctorAppointment/:id",
  authenticate,
  authorize(["doctor", "patient"]),
  validate(sharedValidations.pathSchema, "params"),
  validate(doctorValidations.removeAppointmentSchema),
  doctorControllers.removeAppointment as unknown as RequestHandler,
);

router.patch(
  "/api/doctorImage/:id",
  authenticate,
  authorize(["doctor"]),
  validate(sharedValidations.pathSchema, "params"),
  upload.single("image"),
  doctorControllers.updateImage as unknown as RequestHandler,
);

export default router;
