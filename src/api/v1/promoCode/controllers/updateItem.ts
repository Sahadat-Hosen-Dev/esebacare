import { NextFunction, Request, Response } from "express";
import promoCodeService from "@src/lib/promoCode";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";
import { IUpdatePromoInput } from "@src/types/promoCode";

const updateItem = async (req: Request<IPath, {}, IUpdatePromoInput> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    await promoCodeService.updateItem({ id: req.params.id, user: req.user!, data: req.body });
    res.status(200).json({ message: "updated successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default updateItem;
