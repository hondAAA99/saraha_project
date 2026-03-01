import multer from "multer";
import fs from "fs";

export const upload = ({ customPath = "general", customTypes = [] } = {}) => {
  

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
      cb(null, suffixName + '-' + file.originalname);
    },
  });

  function fileFilter(req, file, cb) {
    console.log(file);
    if (!fileExt.includes(file.mimeType)) {
      cb(new Error(`the file extention must be of type ${fileExt}`));
    }
    cb(null, true);
  }

  const uploadMulter = multer({ storage: storage });

  return uploadMulter;
};
