import { NextFunction, Request, Response } from "express";
import promoCodeService from "@src/lib/promoCode";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";

const findOwn = async (req: Request<IPath> & { user?: AuthUser }, res: Response, next: NextFunction) => {
  try {
    const promoCode = await promoCodeService.findOwn({ id: req.params.id, user: req.user! });
    res.status(200).json(promoCode);
  } catch (e: unknown) {
    next(e);
  }
};

export default findOwn;
