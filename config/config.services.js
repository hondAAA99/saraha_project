import dotenv from "dotenv";
import { resolve } from "node:path";
const NODE_CORS = process.env.NODE_ENV;
const envPaths = {
  production: `.production.env`,
  devolopment: `.devolopment.env`,
};

dotenv.config({ path: resolve(`config/${envPaths[NODE_CORS]}`) });

export const SECRET_ENCRYPTION_KEY = process.env.SECRET_ENCRYPTION_KEY;
export const SECRET_ENCRYPTION_ALGO = process.env.SECRET_ENCRYPTION_ALGO;
export const SECRET_IV_LENGTH = Number(process.env.SECRET_IV_LENGTH);
export const SECRET_ADMIN_ACCESS_TOKEN = process.env.SECRET_ADMIN_ACCESS_TOKEN;
export const SECRET_ADMIN_REFRESH_TOKEN =
  process.env.SECRET_ADMIN_REFRESH_TOKEN;
export const DB_URI = process.env.DB_URI;
export const PORT = process.env.PORT;
export const HOST = process.env.HOST;
export const TOKEN_PREFIX = process.env.TOKEN_PREFIX;
export const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
export const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY;
export const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET;
export const AUDIENCE = process.env.CLOUDINARY_AUDIENCE;
export const SECRET_USER_ACCESS_TOKEN = process.env.SECRET_USER_ACCESS_TOKEN;
export const SECRET_USER_REFRESH_TOKEN = process.env.SECRET_USER_REFRESH_TOKEN;
export const SALT = 14;
export const REDIS_URI = process.env.REDIS_URI;
export const APP_PASSWORDS = process.env.APP_PASSWORDS;
export const APP_USER = process.env.APP_USER;
export const WHITE_LIST = process.env.WHITE_LIST;
export const MAGIC_LINK_SECRET = process.env.MAGIC_LINK_SECRET;
