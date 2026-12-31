import { RequestHandler, Router } from "express";
import userControllers from "@src/api/v1/user";
import authenticate from "@src/middleware/authenticate";
import authorize from "@src/middleware/authorize";
import validate from "@src/middleware/validate";
import sharedValidations from "@src/validations/shared";

const router = Router();

router.get("/api/users", authenticate, authorize(["admin"]), userControllers.findAllItems);

router.delete(
  "/api/users/:id",
  authenticate,
  authorize(["admin"]),
  validate(sharedValidations.pathSchema, "params"),
  userControllers.removeItem as unknown as RequestHandler,
);

export default router;
