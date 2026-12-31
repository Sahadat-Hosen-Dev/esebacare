import doctorService from "@src/lib/doctor";
import healthHubService from "@src/lib/healthHub";
import patientService from "@src/lib/patient";
import promoCodeService from "@src/lib/promoCode";
import User from "@src/model/User";
import { IUser } from "@src/types/auth";
import error from "@src/utils/error";
import { Id } from "@src/types/common";

const findById = (id: string) => User.findById(id);

const findByCredential = (credential: string) => User.findOne({ credential });

const findVerifiedByCredential = (credential: string) =>
  User.findOne({ credential, accountVerified: true });

const findVerifiedWithPassword = (credential: string) =>
  User.findOne({ credential, accountVerified: true }).select("+password");

const findByResetToken = (resetPasswordToken: string) =>
  User.findOne({ resetPasswordToken, resetPasswordExpire: { $gt: new Date() } });

const findPendingByCredential = (credential: string) =>
  User.find({ credential, accountVerified: false }).sort({ createdAt: -1 });

const findUnverifiedBefore = (date: Date) =>
  User.find({ accountVerified: false, createdAt: { $lt: date } });

const findAdmin = () => User.findOne({ role: "admin" });

const create = (payload: Partial<IUser>) => User.create(payload);

const removeMany = async (ids: Id[]) => {
  await User.deleteMany({ _id: { $in: ids } });
};

/** Verified accounts; a doctor appears once approved. */
const findAllItems = async () => {
  const users = await User.find({ accountVerified: true }).select(
    "-password -resetPasswordToken -resetPasswordExpire -verificationCode -verificationCodeExpire",
  );

  const doctorIds = users.filter((user) => user.role === "doctor").map((user) => String(user._id));
  const approved = new Set(await doctorService.findApprovedIds(doctorIds));
  return users.filter((user) => user.role !== "doctor" || approved.has(String(user._id)));
};

/** Delete an account with its profile. Appointments and records stay as history. */
const removeItem = async ({ id, currentUserId }: { id: string; currentUserId: string }) => {
  if (id === currentUserId) throw error(400, "Bad Request", "You cannot delete your own account");

  const user = await User.findById(id);
  if (user?.role === "patient") await patientService.removeProfiles([id]);
  if (user?.role === "doctor") await doctorService.removeProfiles([id]);
  if (user?.role === "healthHub") {
    await healthHubService.removeProfiles([id]);
    await promoCodeService.removeByOwners([id]);
  }
  await User.findByIdAndDelete(id);
};

const findVerifiedIds = async (): Promise<string[]> =>
  (await User.find({ accountVerified: true }, "_id")).map((user) => String(user._id));

const userService = {
  findVerifiedIds,
  findAllItems,
  removeItem,
  findById,
  findByCredential,
  findVerifiedByCredential,
  findVerifiedWithPassword,
  findByResetToken,
  findPendingByCredential,
  findUnverifiedBefore,
  findAdmin,
  create,
  removeMany,
};

export default userService;
