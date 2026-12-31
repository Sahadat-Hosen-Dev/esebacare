import { v2 as cloudinary } from "cloudinary";
import { unlink } from "fs/promises";
import logger from "@src/infra/logger";

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_API_KEY,
  api_secret: process.env.CLOUD_API_SECRET,
});

/** Upload a received file and remove the local copy. Null if there is no file or the upload fails. */
const uploadOnCloudinary = async (localFilePath?: string) => {
  if (!localFilePath) return null;
  try {
    return await cloudinary.uploader.upload(localFilePath, { resource_type: "auto" });
  } catch (e) {
    logger.error("Cloudinary upload failed", e);
    return null;
  } finally {
    await unlink(localFilePath).catch(() => undefined);
  }
};

export default uploadOnCloudinary;
