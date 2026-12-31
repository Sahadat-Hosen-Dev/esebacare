import { RequestHandler, Router } from "express";
import promoCodeControllers from "@src/api/v1/promoCode";
import authenticate from "@src/middleware/authenticate";
import authorize from "@src/middleware/authorize";
import validate from "@src/middleware/validate";
import promoCodeValidations from "@src/validations/promoCode";
import sharedValidations from "@src/validations/shared";

const router = Router();

router.post(
  "/api/promoCode",
  authenticate,
  authorize(["admin"]),
  validate(promoCodeValidations.createSchema),
  promoCodeControllers.createItem as unknown as RequestHandler,
);

router.post(
  "/api/promoCodeValidate",
  authenticate,
  authorize(["patient", "healthHub"]),
  validate(promoCodeValidations.applySchema),
  promoCodeControllers.apply as unknown as RequestHandler,
);

router.get(
  "/api/promoCodes/:id",
  authenticate,
  authorize(["patient", "healthHub"]),
  validate(promoCodeValidations.ownerPathSchema, "params"),
  promoCodeControllers.findOwn as unknown as RequestHandler,
);

router.get(
  "/api/promoCodes",
  authenticate,
  authorize(["admin"]),
  promoCodeControllers.findAllItems as unknown as RequestHandler,
);

router.delete(
  "/api/promoCodes/:id",
  authenticate,
  authorize(["admin"]),
  validate(sharedValidations.pathSchema, "params"),
  promoCodeControllers.removeItem as unknown as RequestHandler,
);

router.patch(
  "/api/promoCodes/:id",
  authenticate,
  authorize(["admin", "healthHub"]),
  validate(sharedValidations.pathSchema, "params"),
  validate(promoCodeValidations.updateSchema),
  promoCodeControllers.updateItem as unknown as RequestHandler,
);

export default router;
