import { v2 as cloudinary } from "cloudinary";
import {
  CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET,
  CLOUDINARY_CLOUD_NAME,
} from "../../../config/config.services.js";

cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
});

export const uploadFile = async ({ folder, path }) => {
  const result = await cloudinary.uploader.upload(path, {
    resource_type: "image",
    folder: `sarahaApp/users/${folder}`,
    use_filename: true,
  });

  return result;
};

export const deleteOneFile = async (public_id, option = {}) => {
  return await cloudinary.uploader.destroy(public_id, option);
};

export const deleteFiles = async (files_ids = []) => {
  for (let file_id of files_ids) {
    await cloudinary.uploader.destroy(file_id);
  }

  return "done";
};

export const deleteAssets = async (files_ids = []) => {
  cloudinary.api.delete_all_resources(files_ids);
};

export const deleteFolder = async () => {
  cloudinary.api.delete_folder();
};
