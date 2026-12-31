import { Schema, model } from "mongoose";
import { IBlog } from "@src/types/blog";

const blogSchema = new Schema<IBlog>(
  {
    title: { type: String, required: true },
    image: { type: String, required: true },
    subTitle: { type: String, required: true },
    header1: { type: String, required: true },
    details1: { type: String, required: true },
    header2: String,
    details2: String,
    header3: String,
    details3: String,
  },
  { timestamps: true },
);

const Blog = model<IBlog>("Blog", blogSchema);

export default Blog;
