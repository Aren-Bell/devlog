import mongoose from 'mongoose';
import {connectDatabase} from '../config/database.js';
import {models} from '../models/index.js';
import {seedPath} from '../scripts/seed-path.js';

let ready;
export async function ensureDatabase(){
  if(ready&&mongoose.connection.readyState===1)return ready;
  if(!ready){
    ready=(async()=>{
      await connectDatabase();
      await Promise.all(models.map(model=>model.init()));
      await seedPath();
    })().catch(error=>{ready=null;throw error;});
  }
  return ready;
}
