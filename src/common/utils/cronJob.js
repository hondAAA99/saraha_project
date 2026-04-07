import { schedule } from "node-cron";
import userModel from "../../DB/models/user.js";
import { deleteMany } from "../../DB/DB.services.js";

export const cronJobDeleteUnconfirmedUsers = () => {
  schedule("0 0 * * *", async () => {
    const dateAfterOneDay = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const result = await deleteMany({
      model: userModel,
      filter: {
        confirmed: { $exists: false },
        createdAt: { $lt: dateAfterOneDay },
      },
    });
    console.log(`cron job deleted ${result.deletedCount} user`);
  });
};
