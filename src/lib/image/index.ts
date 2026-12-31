import { unlink } from "fs/promises";
import uploadOnCloudinary from "@src/infra/cloudinary";
import error from "@src/utils/error";

/** The hosted URL of an uploaded file. */
const upload = async (filePath?: string): Promise<string> => {
  if (!filePath) throw error(400, "Bad Request", "Image is required", "image");

  const response = await uploadOnCloudinary(filePath);
  if (!response?.url) throw error(502, "Bad Gateway", "Image upload failed. Please try again");
  return response.url;
};

/** Remove a received file that will not be uploaded. */
const discard = async (filePath?: string) => {
  if (filePath) await unlink(filePath).catch(() => undefined);
};

const imageService = { upload, discard };

export default imageService;
