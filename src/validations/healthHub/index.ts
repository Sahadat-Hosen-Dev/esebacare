import { z } from "zod";

// Empty values keep what is stored. status is not here: a hub cannot approve itself.
const value = z.string().optional();

const updateSchema = z.object({
  nid: value,
  pharmacyName: value,
  phanmacyReg: value,
  country: value,
  division: value,
  district: value,
  upazila: value,
  category: value,
  description: value,
  phone: value,
  facilities: value,
  service: value,
  number: value,
});

const healthHubValidations = { updateSchema };

export default healthHubValidations;
