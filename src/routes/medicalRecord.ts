import { RequestHandler, Router } from "express";
import medicalRecordControllers from "@src/api/v1/medicalRecord";
import authenticate from "@src/middleware/authenticate";
import authorize from "@src/middleware/authorize";
import validate from "@src/middleware/validate";
import medicalRecordValidations from "@src/validations/medicalRecord";

const router = Router();

router.post(
  "/api/medicalRecord",
  authenticate,
  authorize(["admin"]),
  validate(medicalRecordValidations.medicalRecordSchema),
  medicalRecordControllers.create,
);

router.get(
  "/api/medicalRecord",
  authenticate,
  authorize(["admin", "patient", "doctor"]),
  medicalRecordControllers.findAllItems as unknown as RequestHandler,
);

export default router;
