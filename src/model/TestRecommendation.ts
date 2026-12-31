import { Schema, model } from "mongoose";
import { ITestRecommendation } from "@src/types/testRecommendation";

const testRecommendationSchema = new Schema<ITestRecommendation>({ testName: String, image: String });

const TestRecommendation = model<ITestRecommendation>("TestRecommendation", testRecommendationSchema);

export default TestRecommendation;
