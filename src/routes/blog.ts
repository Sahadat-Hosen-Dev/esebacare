import { RequestHandler, Router } from "express";
import blogControllers from "@src/api/v1/blog";
import authenticate from "@src/middleware/authenticate";
import authorize from "@src/middleware/authorize";
import upload from "@src/middleware/upload";
import validate from "@src/middleware/validate";
import blogValidations from "@src/validations/blog";
import sharedValidations from "@src/validations/shared";

const router = Router();

router.post(
  "/api/blogs",
  authenticate,
  authorize(["admin"]),
  upload.single("image"),
  validate(blogValidations.blogSchema),
  blogControllers.createItem as unknown as RequestHandler,
);

router.get(
  "/api/blogs",
  blogControllers.findAllItems as unknown as RequestHandler,
);

router.get(
  "/api/blogs/:id",
  validate(sharedValidations.pathSchema, "params"),
  blogControllers.findItemById as unknown as RequestHandler,
);

router.patch(
  "/api/blogs/:id",
  authenticate,
  authorize(["admin"]),
  validate(sharedValidations.pathSchema, "params"),
  upload.single("image"),
  validate(blogValidations.blogSchema),
  blogControllers.updateItem as unknown as RequestHandler,
);

router.delete(
  "/api/blogs/:id",
  authenticate,
  authorize(["admin"]),
  validate(sharedValidations.pathSchema, "params"),
  blogControllers.removeItem as unknown as RequestHandler,
);

export default router;
