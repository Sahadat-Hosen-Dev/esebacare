import { RequestHandler, Router } from "express";
import healthHubControllers from "@src/api/v1/healthHub";
import authenticate from "@src/middleware/authenticate";
import authorize from "@src/middleware/authorize";
import upload from "@src/middleware/upload";
import validate from "@src/middleware/validate";
import healthHubValidations from "@src/validations/healthHub";
import sharedValidations from "@src/validations/shared";

const router = Router();

router.get(
  "/api/healthHub",
  healthHubControllers.findAllItems as unknown as RequestHandler,
);

router.get(
  "/api/healthHub/:id",
  authenticate,
  authorize(["healthHub"]),
  validate(sharedValidations.pathSchema, "params"),
  healthHubControllers.findItemById as unknown as RequestHandler,
);

router.patch(
  "/api/healthHub/:id",
  authenticate,
  authorize(["healthHub"]),
  validate(sharedValidations.pathSchema, "params"),
  upload.fields([{ name: "profile" }, { name: "signature" }]),
  validate(healthHubValidations.updateSchema),
  healthHubControllers.updateProfile as unknown as RequestHandler,
);

router.get(
  "/api/healthHub/:id/refAppointments",
  authenticate,
  authorize(["healthHub"]),
  validate(sharedValidations.pathSchema, "params"),
  healthHubControllers.findReferred as unknown as RequestHandler,
);

router.get(
  "/api/allRefAppointments",
  authenticate,
  authorize(["admin"]),
  healthHubControllers.findAllReferred as unknown as RequestHandler,
);

export default router;
