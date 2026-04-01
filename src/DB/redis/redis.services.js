import { redisClient } from "./redis.connection.js";

export const getUserData = ({ email }) => {
  return `user::data::${email}`;
};

export const getTokenName = ({ id }) => {
  return `revokeToken::${id}`;
};

export const getUserTokens = ({ id }) => {
  return `revokeToken::${id}`;
};

export const getOtp = ({ email, subject }) => {
  return `otp::${email}::${subject}`;
};

export const OTPAttempts = ({ email }) => {
  return `otpAttempts::${email}`;
};

export const OTPblock = ({ email }) => {
  return `block::${email}`;
};

export const loginAttempts = ({ email }) => {
  return `login::${email}`;
};

export const blockedLogin = ({ email }) => {
  return `blocked::login::${email}`;
};

export const setvalue = async ({ key, value, ttl }) => {
  try {
    value = typeof value == "string" ? value : JSON.stringify(value, null, 2);
    return ttl
      ? await redisClient.set(key, value, { EX: ttl })
      : await redisClient.set(key, value);
  } catch (error) {
    throw new Error("failed to cache the date");
  }
};

export const getvalue = async ({ key }) => {
  try {
    const data = await redisClient.get(key);
    return JSON.parse(data);
  } catch (err) {
    return await redisClient.get(key);
  }
};
export const updateValue = async ({ key, value, ttl }) => {
  try {
    if (!(await redisClient.exists(key)))
      throw new Error("the key of the cached value is not exists");

    return await setvalue({ key, value, ttl });
  } catch (error) {
    throw new Error("failed to cache the date");
  }
};
export const deleteKey = async (key) => {
  try {
    if (!key.length > 0) throw new Error("there is no key has sent");

    return await redisClient.del(await keys(key));
  } catch (error) {
    throw new Error("failed to delete the date");
  }
};

export const keyExists = async (key) => {
  try {
    return await redisClient.exists(key);
  } catch (error) {
  }
};
export const keys = async (pattern) => {
  try {
    return await redisClient.keys(pattern);
  } catch (error) {
    throw new Error("failed to find the key of the cached data");
  }
};
export const keyExpire = async ({ key }) => {
  try {
    if (!keyExists({ key, ttl }))
      throw new Error("the key of the cached data does not exists");
    return await redisClient.expire(key, ttl);
  } catch (error) {
    throw new Error("failed to cache the date");
  }
};
export const keyTtl = async ({ key }) => {
  try {
    return await redisClient.ttl(key);
  } catch (error) {
    throw new Error("failed to find key ttl the date");
  }
};

export const incrValue = async ({ key }) => {
  return await redisClient.incr(key);
};
