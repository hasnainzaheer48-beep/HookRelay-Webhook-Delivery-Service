import Redis, { RedisOptions } from "ioredis";
import { RedisRole } from "./queueConstants";

export function createRedisConnection(role: RedisRole, options: RedisOptions = {})
{
    const url = process.env.REDIS_URL
    if(!url)
    {
        throw new Error("Redis Url is not set")
    }

    const roleOptions: RedisOptions = 
    (role === 'producer')?
    {
           
    lazyConnect: true,
    connectTimeout: 1000,
    commandTimeout: 1000,
    maxRetriesPerRequest:2 ,
  
    } : {
      
      lazyConnect: true,
      maxRetriesPerRequest:null ,
  }


  return new Redis(url, {
        ...roleOptions,
        ...options,
      })
}