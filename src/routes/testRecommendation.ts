import { RequestHandler, Router } from "express";
import testRecommendationControllers from "@src/api/v1/testRecommendation";
import authenticate from "@src/middleware/authenticate";
import authorize from "@src/middleware/authorize";
import upload from "@src/middleware/upload";
import validate from "@src/middleware/validate";
import testRecommendationValidations from "@src/validations/testRecommendation";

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
  upload.single("image"),
  testRecommendationControllers.updateResult as unknown as RequestHandler,
);

router.delete(
  "/api/testRecommendations/:id",
  authenticate,
  authorize(["doctor"]),
  testRecommendationControllers.removeItem as unknown as RequestHandler,
);

export default router;
