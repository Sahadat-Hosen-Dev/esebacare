import imageService from "@src/lib/image";
import Blog from "@src/model/Blog";
import { IBlogInput } from "@src/types/blog";
import error from "@src/utils/error";

const findAllItems = () => Blog.find().sort({ createdAt: -1 });

const findItemById = async (id: string) => {
  const blog = await Blog.findById(id);
  if (!blog) throw error(404, "Not Found", "Blog not found");
  return blog;
};

/** Save, answering 400 with the model's message when a field is missing. */
const save = async (blog: InstanceType<typeof Blog>) => {
  try {
    await blog.save();
  } catch (e) {
    throw error(400, "Bad Request", (e as Error).message);
  }
};

const create = async (data: IBlogInput, filePath?: string) => {
  const image = await imageService.upload(filePath);
  await save(new Blog({ ...data, image }));
};

const updateItem = async (id: string, data: IBlogInput, filePath?: string) => {
  const blog = await findItemById(id);
  if (filePath) blog.image = await imageService.upload(filePath);
  blog.set(data);
  await save(blog);
};

const removeItem = async (id: string) => {
  if (!(await Blog.findByIdAndDelete(id))) throw error(404, "Not Found", "Blog not found");
};

const blogService = { findAllItems, findItemById, create, updateItem, removeItem };

export default blogService;
