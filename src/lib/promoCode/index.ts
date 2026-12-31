import PromoCode from "@src/model/PromoCode";

/** A new health hub gets its registration number as promo code, or a random one if that is taken. */
const createForOwner = async (creatorId: string, requestedCode: unknown) => {
  const taken = await PromoCode.findOne({ code: requestedCode });
  const code = taken ? Math.random().toString(36).substring(2, 10).toUpperCase() : requestedCode;

  await PromoCode.updateOne(
    { code },
    { $setOnInsert: { creatorId, percentage: 10 } },
    { upsert: true },
  );
};

const removeByOwners = async (ids: unknown[]) => {
  await PromoCode.deleteMany({ creatorId: { $in: ids } });
};

const findByCode = (code: string) => PromoCode.findOne({ code });

const promoCodeService = {
  createForOwner,
  removeByOwners,
  findByCode,
};

export default promoCodeService;
