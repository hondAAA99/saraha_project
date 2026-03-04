import { v2 as cloudinary } from "cloudinary";
import {
  CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET,
  CLOUDINARY_CLOUD_NAME,
} from "../../../config/env.services.js";

cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
});

export const uploadFile = async (path) => {
  return await cloudinary.uploader.upload(path);
};

export const deleteFile = async (public_id, option = {}) => {
  cloudinary.uploader.destroy(public_id, option);
};
