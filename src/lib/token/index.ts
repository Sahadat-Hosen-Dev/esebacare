import jwt from "jsonwebtoken";
import { AuthPayload } from "@src/types/token";

const secret = () => process.env.JWT_SECRET_KEY as string;

// No expiry yet: adding one logs every user out (see docs/refactor-plan.md)
const generateToken = (payload: AuthPayload): string => jwt.sign(payload, secret());

// Throws the jsonwebtoken error as it is, so responses stay what the frontend gets today
const verifyToken = (token: string): AuthPayload => jwt.verify(token, secret()) as AuthPayload;

const tokenService = { generateToken, verifyToken };

export default tokenService;
