import HealthHub from "@src/model/HealthHub";
import { IUploadedFiles } from "@src/types/auth";

const textKeys = [
  "nid", "pharmacyName", "phanmacyReg", "country", "division", "district", "upazila", "category",
  "description", "facilities", "phone",
];

const existsByPharmacyReg = async (phanmacyReg: unknown) =>
  Boolean(await HealthHub.findOne({ phanmacyReg }));

const existsByNid = async (nid: unknown) => Boolean(await HealthHub.findOne({ nid }));

const createProfile = async (userId: string, data: Record<string, unknown>, images: IUploadedFiles) => {
  await HealthHub.create({
    ...Object.fromEntries(textKeys.map((key) => [key, data[key] || ""])),
    _id: userId,
    profile: images.profile ?? "",
    pharmacyImage: images.signature ?? "",
    payment: { service: data.service || "", number: data.number || "" },
    status: "pending", // only an admin may approve
  });
};

const removeProfiles = async (ids: unknown[]) => {
  await HealthHub.deleteMany({ _id: { $in: ids } });
};

const healthHubService = { existsByPharmacyReg, existsByNid, createProfile, removeProfiles };

export default healthHubService;
