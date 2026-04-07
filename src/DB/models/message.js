import mongoose, { model, Schema } from "mongoose";

const messageSchema = Schema(
  {
    content: {
      type: String,
      required: true,
    },
    attachments: {
      type: Array,
      required: true,
    },
    userId: { type: Schema.Types.ObjectId, required: true, ref: "users" },
  },
  {
    timestamps: true,
    strictQuery: true,
  },
);

export const messageModel =
  mongoose.models.message || model("message", messageSchema);
