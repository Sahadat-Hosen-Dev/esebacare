import { NextFunction, Request, Response } from "express";
import healthHubService from "@src/lib/healthHub";
import { AuthUser } from "@src/types/auth";
import { IPath } from "@src/types/common";
import { IUpdateHealthHubInput } from "@src/types/healthHub";

type Files = Partial<Record<"profile" | "signature", { path: string }[]>>;

const updateProfile = async (
  req: Request<IPath, {}, IUpdateHealthHubInput> & { user?: AuthUser },
  res: Response,
  next: NextFunction,
) => {
  try {
    const uploaded = (req.files ?? {}) as Files;
    const files = { profile: uploaded.profile?.[0]?.path, signature: uploaded.signature?.[0]?.path };
    await healthHubService.updateProfile({ id: req.params.id, user: req.user!, data: req.body, files });
    res.status(200).json({ message: "updated successfully" });
  } catch (e: unknown) {
    next(e);
  }
};

export default updateProfile;
