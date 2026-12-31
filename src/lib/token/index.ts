import jwt, { SignOptions } from "jsonwebtoken";
import { AuthPayload } from "@src/types/token";
import error from "@src/utils/error";

const secret = () => process.env.JWT_SECRET_KEY as string;

const generateToken = (payload: AuthPayload): string =>
  jwt.sign(payload, secret(), { expiresIn: (process.env.JWT_EXPIRES_IN || "7d") as SignOptions["expiresIn"] });

const verifyToken = (token: string): AuthPayload => {
  try {
    return jwt.verify(token, secret()) as AuthPayload;
  } catch {
    throw error(401, "Unauthorized", "Session expired. Please log in again");
  }
};

const tokenService = { generateToken, verifyToken };

export default tokenService;
