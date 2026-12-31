import { z } from "zod";
import { objectId } from "@src/validations/shared";

const value = z.unknown().optional();

// apppintmentID is the field name the frontend sends
const createSchema = z.object({ testName: value, image: value, apppintmentID: objectId("apppintmentID") });

const testRecommendationValidations = { createSchema };

export default testRecommendationValidations;
