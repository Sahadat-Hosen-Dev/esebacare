import Doctor from "@src/model/Doctor";
import { IUploadedFiles } from "@src/types/auth";

const profileKeys = [
  "firstName", "lastName", "dateOfBirth", "mobile", "nidOrPassport", "nationality", "gender", "fee",
  "organization", "biography", "title", "bmdcNumber", "bmdcExpiryDate", "degrees", "speciality",
  "yearOfExperience", "designation",
];

const createProfile = async (userId: string, data: Record<string, unknown>, images: IUploadedFiles) => {
  await Doctor.create({
    ...Object.fromEntries(profileKeys.map((key) => [key, data[key]])),
    _id: userId,
    profile: images.profile ?? "",
    signature: images.signature ?? "",
    schedule: JSON.parse((data.schedule as string) || "[]"),
  });
};

const removeProfiles = async (ids: unknown[]) => {
  await Doctor.deleteMany({ _id: { $in: ids } });
};

const doctorService = { createProfile, removeProfiles };

export default doctorService;
