import { z } from "zod";
import testRecommendationValidations from "@src/validations/testRecommendation";

export interface ITestRecommendation {
  testName?: string;
  /** Uploaded result */
  image?: string;
}

export type ICreateTestInput = z.infer<typeof testRecommendationValidations.createSchema>;
