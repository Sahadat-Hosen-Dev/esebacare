import { z } from "zod";

const value = z.unknown().optional();

// apppintmentID is the field name the frontend sends
const createSchema = z.object({ testName: value, image: value, apppintmentID: z.string() });

const testRecommendationValidations = { createSchema };

export default testRecommendationValidations;
