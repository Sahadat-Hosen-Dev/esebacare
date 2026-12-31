import { RequestHandler, Router } from "express";
import testRecommendationControllers from "@src/api/v1/testRecommendation";
import authenticate from "@src/middleware/authenticate";
import authorize from "@src/middleware/authorize";
import { uploadDocument } from "@src/middleware/upload";
import validate from "@src/middleware/validate";
import testRecommendationValidations from "@src/validations/testRecommendation";
import sharedValidations from "@src/validations/shared";

const router = Router();

router.post(
  "/api/testRecommendations",
  authenticate,
  authorize(["doctor"]),
  validate(testRecommendationValidations.createSchema),
  testRecommendationControllers.createItem as unknown as RequestHandler,
);

router.patch(
  "/api/testRecommendations/:id",
  authenticate,
  authorize(["patient", "healthHub"]),
  validate(sharedValidations.pathSchema, "params"),
  uploadDocument.single("image"),
  testRecommendationControllers.updateResult as unknown as RequestHandler,
);

router.delete(
  "/api/testRecommendations/:id",
  authenticate,
  authorize(["doctor"]),
  validate(sharedValidations.pathSchema, "params"),
  testRecommendationControllers.removeItem as unknown as RequestHandler,
);

export default router;
