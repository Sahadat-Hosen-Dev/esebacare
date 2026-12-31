import appointmentService from "@src/lib/appointment";
import imageService from "@src/lib/image";
import TestRecommendation from "@src/model/TestRecommendation";
import { ICreateTestInput } from "@src/types/testRecommendation";

const create = async ({ testName, image, apppintmentID }: ICreateTestInput) => {
  const test = await TestRecommendation.create({ testName, image } as object);
  await appointmentService.addTest(apppintmentID, test._id);
  return test;
};

const uploadResult = async (id: string, filePath?: string) => {
  const image = await imageService.upload(filePath);
  return TestRecommendation.findByIdAndUpdate(id, { $set: { image } }, { new: true });
};

const removeItem = async (id: string) => {
  await TestRecommendation.findByIdAndDelete(id);
};

const testRecommendationService = { create, uploadResult, removeItem };

export default testRecommendationService;
