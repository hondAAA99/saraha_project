import multer from "multer";
import fs from "fs";
import { multerFilePath } from "../enum/multerFilePaths.js";

export const uploadLocal = ({
  customPath = multerFilePath.general,
  customTypes = [],
} = {}) => {
  const fullPath = () => {
    if (customPath == multerFilePath.general ) return `uploads/${customPath}`;
    else if (customPath == multerFilePath.messages)
      return `uploads/${customPath}/${req.body.userId}`;
    else return `uploads/${multerFilePath.users}/${req.body.email ?? req.user.email}`;
  };
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(`${fullPath}`, { recursive: true });
      }
      cb(null, `${fullPath}`);
    },
    filename: (req, file, cb) => {
      const suffixName = Date.now() + "-" + Math.random(Math.random() * 1e9);
      cb(null, `localStorage---` + suffixName + "-" + file.originalname);
    },
  });

  function fileFilter(req, file, cb) {
    if (!customTypes.includes(file.mimetype)) {
      return cb(new Error(`the file extension must be of type ${customTypes}`));
    }
    cb(null, true);
  }

  return multer({ storage, fileFilter });
};

export const uploadHost = ({ customTypes = [] } = {}) => {
  const storage = multer.diskStorage({});

  function fileFilter(req, file, cb) {
    if (!customTypes.includes(file.mimetype)) {
      return cb(new Error(`the file extention must be of type ${customTypes}`));
    }
    cb(null, true);
  }
  const uploadMulter = multer({ storage, fileFilter });
  return uploadMulter;
};
