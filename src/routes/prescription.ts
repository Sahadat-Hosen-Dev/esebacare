import { RequestHandler, Router } from "express";
import prescriptionControllers from "@src/api/v1/prescription";
import authenticate from "@src/middleware/authenticate";
import authorize from "@src/middleware/authorize";
import validate from "@src/middleware/validate";
import prescriptionValidations from "@src/validations/prescription";
import sharedValidations from "@src/validations/shared";

const router = Router();

router.post(
  "/api/prescriptions",
  authenticate,
  authorize(["doctor"]),
  validate(prescriptionValidations.createSchema),
  prescriptionControllers.createItem as unknown as RequestHandler,
);

router.patch(
  "/api/prescriptions/:id",
  authenticate,
  authorize(["doctor"]),
  validate(sharedValidations.pathSchema, "params"),
  validate(prescriptionValidations.updateSchema),
  prescriptionControllers.updateItem as unknown as RequestHandler,
);

router.delete(
  "/api/prescriptions/:id",
  authenticate,
  authorize(["doctor"]),
  validate(sharedValidations.pathSchema, "params"),
  prescriptionControllers.removeItem as unknown as RequestHandler,
);

router.get(
  "/api/prescriptions/:id",
  authenticate,
  authorize(["doctor", "patient", "healthHub"]),
  validate(sharedValidations.pathSchema, "params"),
  prescriptionControllers.findItemById as unknown as RequestHandler,
);

export default router;
