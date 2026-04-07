import mongoose, { Schema , model } from "mongoose";

const invokeTokensSchema = Schema({
    tokenId : {
        type : Schema.Types.String,
        require : true,
        unique : true
    },
    userId : {
        type : Schema.Types.ObjectId,
        require : true,
        unique : true,
        ref : 'users',
    },
    expireAt : {
        type : Schema.Types.Date
    }
},{
    strictQuery : true ,
})

invokeTokensSchema.index({expireAt : 1 }, { expireAfterSeconds : 0 });

export const invoketokensModel = mongoose.models.invokeTokens || mongoose.model('invokeTokens',invokeTokensSchema)