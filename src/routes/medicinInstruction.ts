import { RequestHandler, Router } from "express";
import medicinInstructionControllers from "@src/api/v1/medicinInstruction";
import authenticate from "@src/middleware/authenticate";
import authorize from "@src/middleware/authorize";
import validate from "@src/middleware/validate";
import medicinInstructionValidations from "@src/validations/medicinInstruction";
import sharedValidations from "@src/validations/shared";

const router = Router();

router.post(
  "/api/medicinInstructions",
  authenticate,
  authorize(["doctor"]),
  validate(medicinInstructionValidations.createSchema),
  medicinInstructionControllers.createItem as unknown as RequestHandler,
);

router.patch(
  "/api/medicinInstructions/:id",
  authenticate,
  authorize(["doctor"]),
  validate(sharedValidations.pathSchema, "params"),
  validate(medicinInstructionValidations.updateSchema),
  medicinInstructionControllers.updateItem as unknown as RequestHandler,
);

router.delete(
  "/api/medicinInstructions/:id",
  authenticate,
  authorize(["doctor"]),
  validate(sharedValidations.pathSchema, "params"),
  medicinInstructionControllers.removeItem as unknown as RequestHandler,
);

export default router;
