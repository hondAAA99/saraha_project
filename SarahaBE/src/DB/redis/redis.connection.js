// import redis from 'redis'
// import { REDIS_URI } from '../../../config/env.services.js'

// const redisClient = redis.createClient({
//     URI : REDIS_URI
// })

// export const redisConnection = async ()=> {
// try {
//     await redisClient.connect();
//     console.log('connected to redis succeded')

// }catch(err){
//     throw new Error('error in redis connection',{cause : 403})
// }
// }