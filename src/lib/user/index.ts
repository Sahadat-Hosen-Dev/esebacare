import User from "@src/model/User";
import { IUser } from "@src/types/auth";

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

const removeMany = async (ids: unknown[]) => {
  await User.deleteMany({ _id: { $in: ids } });
};

const userService = {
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
