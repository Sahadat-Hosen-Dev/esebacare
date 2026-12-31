import { z } from "zod";

// Which fields are required is the model's rule. Other fields are dropped.
const value = z.unknown().optional();

const blogSchema = z.object({
  title: value,
  subTitle: value,
  header1: value,
  details1: value,
  header2: value,
  details2: value,
  header3: value,
  details3: value,
});

const blogValidations = { blogSchema };

export default blogValidations;
