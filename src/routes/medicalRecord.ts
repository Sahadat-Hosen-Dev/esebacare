import { Router } from "express";
import medicalRecordControllers from "@src/api/v1/medicalRecord";
import validate from "@src/middleware/validate";
import medicalRecordValidations from "@src/validations/medicalRecord";

const router = Router();

router.post(
  "/api/medicalRecord",
  validate(medicalRecordValidations.medicalRecordSchema),
  medicalRecordControllers.create,
);

router.get("/api/medicalRecord", medicalRecordControllers.findAllItems);

export default router;
