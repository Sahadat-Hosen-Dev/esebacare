import { z } from "zod";
import blogValidations from "@src/validations/blog";

export interface IBlog {
  title: string;
  image: string;
  subTitle: string;
  header1: string;
  details1: string;
  header2?: string;
  details2?: string;
  header3?: string;
  details3?: string;
}

export type IBlogInput = z.infer<typeof blogValidations.blogSchema>;
