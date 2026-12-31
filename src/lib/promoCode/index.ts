import healthHubService from "@src/lib/healthHub";
import patientService from "@src/lib/patient";
import PromoCode from "@src/model/PromoCode";
import { AuthUser } from "@src/types/auth";
import { ICreatePromoInput, IUpdatePromoInput } from "@src/types/promoCode";
import assertOwner from "@src/utils/assertOwner";
import error from "@src/utils/error";
import { Id } from "@src/types/common";

/** A new health hub gets its registration number as promo code, or a random one if that is taken. */
const createForOwner = async (creatorId: string, requestedCode: string) => {
  const taken = await PromoCode.findOne({ code: requestedCode });
  const code = taken ? Math.random().toString(36).substring(2, 10).toUpperCase() : requestedCode;

  await PromoCode.updateOne(
    { code },
    { $setOnInsert: { creatorId, percentage: 10 } },
    { upsert: true },
  );
};

const removeByOwners = async (ids: Id[]) => {
  await PromoCode.deleteMany({ creatorId: { $in: ids } });
};

const findByCode = (code: string) => PromoCode.findOne({ code });

const create = async (data: ICreatePromoInput) => {
  if (await findByCode(data.code)) throw error(400, "Bad Request", "Already use this promoCode", "code");
  return PromoCode.create(data as object);
};

/** Check a code for the logged-in user; a patient's is remembered and prices their booking. */
const apply = async ({ code, user }: { code: string; user: AuthUser }) => {
  const promo = await PromoCode.findOne({ code }).populate("creatorId", "username role");
  if (!promo) return null;

  if (user.role !== "patient") return { valid: "notValid", percent: 0, author: promo.creatorId };
  await patientService.setPromoCode(String(user._id), code);
  return { valid: "patient", percent: promo.percentage, author: promo.creatorId };
};

const findOwn = async ({ id, user }: { id: string; user: AuthUser }) => {
  assertOwner(id, user);
  const promo = await PromoCode.findOne({ creatorId: id });
  if (!promo) throw error(400, "Bad Request", "promoCode not found");
  return promo;
};

/** Every code with its owner, and the pharmacy name for health hubs. */
const findAllItems = async () => {
  const promos = await PromoCode.find().populate<{ creatorId: { _id: unknown; role?: string; username?: string } | null }>("creatorId", "username role");
  const hubIds = promos.filter((p) => p.creatorId?.role === "healthHub").map((p) => String(p.creatorId!._id));
  const names = await healthHubService.findNames(hubIds);

  return promos.map((promo) => {
    const owner = promo.creatorId;
    const pharmacyName = owner?.role === "healthHub" ? names.get(String(owner._id)) : undefined;
    return {
      _id: promo._id,
      code: promo.code,
      percentage: promo.percentage,
      author: { username: owner?.username, role: owner?.role },
      healthHub: pharmacyName === undefined ? null : { pharmacyName },
    };
  });
};

const removeItem = async (id: string) => {
  if (!(await PromoCode.findByIdAndDelete(id))) throw error(400, "Bad Request", "Promo Code not found");
};

/** Admins change code and percentage; a health hub only the text of its own code. */
const updateItem = async ({ id, user, data }: { id: string; user: AuthUser; data: IUpdatePromoInput }) => {
  const promo = await PromoCode.findById(id);
  if (!promo) throw error(404, "Not Found", "Not Found Any Promocode!");
  const isAdmin = user.role === "admin";
  if (!isAdmin) assertOwner(String(promo.creatorId), user);
  if (data.code && (await PromoCode.exists({ code: data.code, _id: { $ne: id } }))) {
    throw error(400, "Bad Request", "This code is already used!", "code");
  }

  if (data.code) promo.code = data.code;
  if (isAdmin && data.percentage !== undefined) promo.set("percentage", data.percentage);
  await promo.save();
};

const promoCodeService = {
  create,
  apply,
  findOwn,
  findAllItems,
  removeItem,
  updateItem,
  createForOwner,
  removeByOwners,
  findByCode,
};

export default promoCodeService;
