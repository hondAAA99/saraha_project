
export const create = async ({ model, data, options } = {}) => {
  return await model.create(data);
};
export const find = async ({model, filter = {} , option = {}}) => {
  return await model.findOne(filter, option);
};

export const findUserById = async ({ model, userId , options = {} } = {}) => {
  return await model.findById(userId,options.select);
};

export const findAndUpdate = async ({ model, id, update, options }) => {
  return await model.findByIdAndUpdate(id, update, options);
};
