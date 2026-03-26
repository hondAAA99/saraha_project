import mongoose, { Schema, model } from "mongoose";
import gender from "../../common/enum/gender.js";
import role from "../../common/enum/role.js";
import provider from "../../common/enum/provider.js";
const userSchema = Schema(
  {
    firstName: {
      type: String,
      require: true,
      minLength: 4,
      maxLength: 15,
    },
    lastName: { type: String, require: true, minLength: 4, maxLength: 15 },
    age: { type: Number, require: true, min: 13, max: 60 },
    email: {
      type: String,
      require: true,
      unique: true,
    },
    phone: {
      type: String,
      require: function () {
        return provider.google ? false : true;
      },
    },
    password: {
      type: String,
      require: function () {
        return provider.google ? false : true;
      },
    },
    gender: { type: String, enum: gender, default: gender.male },
    provider: {
      type: String,
      require: true,
      enum: provider,
      default: provider.system,
    },
    confirmed: {
      type: Schema.Types.Boolean,
    },
    twoStepVerfiction: {
      types: Schema.Types.Boolean,
    },
    role: {
      type: String,
      enum: role,
      default: role.user,
    },
    profilePhoto: {
      type: Schema.Types.Array,
    },
    coverPhoto: {
      type: Schema.Types.Array,
    },
    gallery: {
      type: Schema.Types.Array,
    },
    Credential: {
      type: Date,
    },
    countSearch: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    strictQuery: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
  },
);

userSchema
  .virtual("userName")
  .get(function () {
    return this.firstName + " " + this.lastName;
  })
  .set(function (v) {
    let [fn, ln] = v.split(" ");
    this.firstName = fn;
    this.lastName = ln;
  });

const userModel = mongoose.models.user || model("users", userSchema);

export default userModel;
