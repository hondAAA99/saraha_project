import multer from "multer";
import { uploadFile } from "../utils/cloudinary.js";
import fs from "fs";

export const uploadLocal = ({
  customPath = "general",
  customTypes = [],
} = {}) => {
  const fullPath = `uploads/${customPath}`;
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(`uploads/${customPath}`, { recursive: true });
  }

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, fullPath);
    },
    filename: (req, file, cb) => {
      const suffixName = Date().now + "-" + Math.random(Math.random() * 1e9);
      cb(null, 'localStorage---'+ suffixName + "-" + file.originalname);
    },
  });

  function fileFilter(req, file, cb) {
    if (!customTypes.includes(file.mimetype)) {
      cb(new Error(`the file extention must be of type ${customTypes}`));
    }
    cb(null, true);
  }
  const uploadMulter = multer({ storage: storage, fileFilter });
  return uploadMulter;
};

export const uploadHost = ({
  customPath = "general",
  customTypes = [],
} = {}) => {
  const storage = multer.diskStorage({
    fileName : function(rq,file,cb){
      const suffixName = Date().now + "-" + Math.random(Math.random() * 1e9);
      cb(null, 'cloudStorage---'+ suffixName + "-" + file.originalname);
    }
  });

  function fileFilter(req, file, cb) {
    if (!customTypes.includes(file.mimetype)) {
      cb(new Error(`the file extention must be of type ${customTypes}`));
    }
    cb(null, true);
  }

  const uploadMulter = multer({ storage , fileFilter });
  return uploadMulter;
};
