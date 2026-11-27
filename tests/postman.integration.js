import assert from 'node:assert/strict';
import newman from 'newman';
import mongoose from 'mongoose';
import {readFile} from 'node:fs/promises';
import {connectDatabase} from '../src/config/database.js';
import {app} from '../src/app.js';
import {models} from '../src/models/index.js';
import {seedPath} from '../src/scripts/seed-path.js';

const dbName=`devlog_postman_${Date.now()}`;
let server,connected=false;
try{
 await connectDatabase({dbName});connected=true;
 await Promise.all(models.map(model=>model.init()));
 await seedPath();
 server=await new Promise(resolve=>{const server=app.listen(0,'127.0.0.1',()=>resolve(server));});
 const collection=JSON.parse(await readFile(new URL('../postman/DevLog.postman_collection.json',import.meta.url),'utf8'));
 const summary=await new Promise((resolve,reject)=>newman.run({collection,envVar:[{key:'baseUrl',value:`http://127.0.0.1:${server.address().port}/api`}],reporters:['cli','json'],reporter:{json:{export:'postman/results.json'}}},(error,summary)=>error?reject(error):resolve(summary)));
 assert.equal(summary.run.failures.length,0,'Postman collection failures');
 console.log('PASS: Postman collection via Newman, isolated Atlas database.');
}finally{
 if(server)await new Promise(resolve=>server.close(resolve));
 if(connected){assert.equal(mongoose.connection.name,dbName);assert.ok(dbName.startsWith('devlog_postman_'));await mongoose.connection.dropDatabase();}
 await mongoose.disconnect();
}
