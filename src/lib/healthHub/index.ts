import appointmentService from "@src/lib/appointment";
import imageService from "@src/lib/image";
import HealthHub from "@src/model/HealthHub";
import { AuthUser } from "@src/types/auth";
import { IUpdateHealthHubInput } from "@src/types/healthHub";
import assertOwner from "@src/utils/assertOwner";
import error from "@src/utils/error";
import { IUploadedFiles } from "@src/types/auth";
import { Id } from "@src/types/common";

const textKeys = [
  "nid", "pharmacyName", "phanmacyReg", "country", "division", "district", "upazila", "category",
  "description", "facilities", "phone",
];

const existsByPharmacyReg = async (phanmacyReg: string) =>
  Boolean(await HealthHub.findOne({ phanmacyReg }));

const existsByNid = async (nid: string) => Boolean(await HealthHub.findOne({ nid }));

const createProfile = async (userId: string, data: Record<string, unknown>, images: IUploadedFiles) => {
  await HealthHub.create({
    ...Object.fromEntries(textKeys.map((key) => [key, data[key] || ""])),
    _id: userId,
    profile: images.profile ?? "",
    pharmacyImage: images.signature ?? "",
    payment: { service: (data.service || "") as "bKash", number: (data.number || "") as string },
    status: "pending", // only an admin may approve
  });
};

const removeProfiles = async (ids: Id[]) => {
  await HealthHub.deleteMany({ _id: { $in: ids.map(String) } });
};

const addAppointment = async (id: Id, appointmentId: Id) => {
  await HealthHub.findByIdAndUpdate(id, { $push: { appointments: appointmentId } });
};

const removeAppointment = async (id: Id, appointmentId: Id) => {
  await HealthHub.findByIdAndUpdate(id, { $pull: { appointments: appointmentId } });
};

type Own = { id: string; user: AuthUser };

/** The public list: no national id, payment account or referral list. */
const findAllItems = async () => {
  const hubs = await HealthHub.find().sort({ createdAt: -1 }).select("-nid -payment").lean();
  return hubs.map((hub) => ({ ...hub, appointments: [] }));
};

const findOwn = async ({ id, user }: Own) => {
  assertOwner(id, user);
  const hub = await HealthHub.findById(id);
  if (!hub) throw error(404, "Not Found", "Health hub not found");
  return hub;
};

const findItemById = async (own: Own) =>
  (await findOwn(own)).populate({
    path: "appointments",
    populate: [
      { path: "testRecommendation" },
      { path: "patient" },
      { path: "doctor" },
      { path: "prescription", populate: "medicinInstructions" },
    ],
  });

interface IUpdate extends Own {
  data: IUpdateHealthHubInput;
  files: { profile?: string; signature?: string };
}

const updateProfile = async ({ id, user, data, files }: IUpdate) => {
  let hub;
  try {
    hub = await findOwn({ id, user });
    if (data.nid && (await HealthHub.exists({ nid: data.nid, _id: { $ne: id } }))) {
      throw error(400, "Bad Request", "NID already exists", "nid");
    }
    if (data.phanmacyReg && (await HealthHub.exists({ phanmacyReg: data.phanmacyReg, _id: { $ne: id } }))) {
      throw error(400, "Bad Request", "phanmacyReg already exists", "phanmacyReg");
    }
  } catch (e) {
    await imageService.discard(files.profile);
    await imageService.discard(files.signature);
    throw e;
  }

  const { service, number, ...text } = data;
  hub.set(Object.fromEntries(Object.entries(text).filter(([, value]) => value)));
  if (files.profile) hub.profile = await imageService.upload(files.profile);
  // The frontend sends the pharmacy photo as "signature"
  if (files.signature) hub.pharmacyImage = await imageService.upload(files.signature);
  if (service) hub.set("payment.service", service);
  if (number) hub.set("payment.number", number);
  await hub.save();
};

/** Appointments made with the hub's promo code, not booked by the hub itself. */
const findReferred = async (own: Own) => {
  const hub = await findOwn(own);
  return appointmentService.findReferred(own.id, hub.appointments);
};

/** Pharmacy name by hub id. */
const findNames = async (ids: Id[]) =>
  new Map(
    (await HealthHub.find({ _id: { $in: ids.map(String) } }, "pharmacyName")).map((hub) => [String(hub._id), hub.pharmacyName ?? ""]),
  );

const healthHubService = {
  findNames,
  findAllItems,
  findItemById,
  updateProfile,
  findReferred,
  existsByPharmacyReg,
  existsByNid,
  createProfile,
  removeProfiles,
  addAppointment,
  removeAppointment,
};

export default healthHubService;
