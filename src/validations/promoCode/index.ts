import { z } from "zod";
import { objectId } from "@src/validations/shared";

const value = z.unknown().optional();

const createSchema = z.object({ creatorId: value, code: z.string().min(1), percentage: value });

const updateSchema = z.object({ code: z.string().min(1).optional(), percentage: value });

const applySchema = z.object({ code: z.string().default("") });

const ownerPathSchema = z.object({ id: objectId("user id") });

const promoCodeValidations = { createSchema, updateSchema, applySchema, ownerPathSchema };

export default promoCodeValidations;
