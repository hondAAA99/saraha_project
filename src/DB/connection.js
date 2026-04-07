import mongoose from "mongoose";
import { DB_URI } from "../../config/config.services.js";

export const DB_Connection = async () => {
  return await mongoose.connect(DB_URI, { serverSelectionTimeoutMS: 5000 });
};

DB_Connection()
  .then(() => {
    console.log(`connected to DB`);
  })
  .catch((e) => {
    throw new Error("error when connecting to database", { cause: 501 });
  });
