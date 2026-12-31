import { randomUUID } from "crypto";
import path from "path";
import multer from "multer";
import error from "@src/utils/error";

const maxSize = 10 * 1024 * 1024;
const images = [".jpg", ".jpeg", ".png", ".webp", ".gif"];

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, "uploads"),
  // The sender's file name is never used on disk
  filename: (_req, file, cb) => cb(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
});

const accept = (extensions: string[]) =>
  multer({
    storage,
    limits: { fileSize: maxSize, files: 3 },
    fileFilter: (_req, file, cb) => {
      if (extensions.includes(path.extname(file.originalname).toLowerCase())) return cb(null, true);
      cb(error(400, "Bad Request", `Allowed file types: ${extensions.join(", ")}`, file.fieldname));
    },
  });

/** Photos and signatures */
const upload = accept(images);

/** Test results may also be PDFs */
export const uploadDocument = accept([...images, ".pdf"]);

export default upload;
