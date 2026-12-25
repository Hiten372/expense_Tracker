import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { openStore } from '../config/database.js';
import { createApp } from '../app.js';
import { createSession } from '../middleware/session.js';
import { Transaction } from '../models/transaction.js';

assert(process.env.MONGOD_BIN, 'Set MONGOD_BIN to the local mongod executable');
const dir = await mkdtemp(join(tmpdir(), 'ledger-'));
const db = spawn(process.env.MONGOD_BIN, ['--dbpath',dir,'--bind_ip','127.0.0.1','--port','0'], { windowsHide:true });
const exited = once(db,'exit');
let server;
try {
  let log = '';
  let port;
  for await (const chunk of db.stdout.iterator({destroyOnReturn:false})) {
    log += chunk;
    port = log.match(/Waiting for connections.*?"port":(\d+)/)?.[1];
    if (port) break;
  }
  db.stdout.resume();
  assert(Number(port), log.slice(-500));
  const uri = 'mongodb://127.0.0.1:'+port+'/bench';
  const [store, shared] = await Promise.all([openStore(uri), openStore(uri)]);
  assert.equal(store, shared);
  server = createApp(store,createSession(randomUUID())).listen(0,'127.0.0.1');
  await once(server,'listening');
  let cookie = '';
  async function request(path, status=200, body, method=body?'POST':'GET', headers={}) {
    const res = await fetch('http://127.0.0.1:'+server.address().port+'/api'+path,{
      method, headers:{...headers,cookie,'content-type':'application/json'}, body:JSON.stringify(body)
    });
    assert.equal(res.status,status,path);
    if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0];
    return res.status===204 ? null : res.json();
  }
  async function measure(label, count, fn) {
    const samples = [];
    let result;
    for(let i=0;i<count;i++){
      const start = performance.now();
      result = await fn();
      samples.push(performance.now()-start);
    }
    console.log(label, samples.sort((a,b)=>a-b)[Math.floor(count/2)].toFixed(1),'ms');
    return result;
  }
  const credentials = {email:'Test@example.org',password:randomUUID()};
  const {user} = await measure('register',1,()=>request('/auth/register',201,credentials));
  assert.deepEqual(Object.keys(user).sort(),['email','id']);
  await measure('login',1,()=>request('/auth/login',200,credentials));
  await measure('unknown',1,()=>request('/auth/login',401,{...credentials,email:'unknown@example.org'}));
  await request('/auth/login',401,{...credentials,password:'incorrect'});
  await request('/auth/register',409,credentials);
  const fund = await request('/funds',201,{name:'Test'});
  const draft = {date:'2026-10-01',type:'expense',category:'Food',description:'Lunch',cents:100};
  await Transaction.collection.insertMany(Array.from({length:5000},(_,i)=>({
    ...draft,ownerId:user.id,_id:randomUUID(),date:'2026-10-'+String(i%28+1).padStart(2,'0')
  })));
  const item = await measure('create',21,()=>request('/transactions',201,draft,'POST',{'Idempotency-Key':randomUUID()}));
  await measure('fund-linked insert',21,()=>request('/transactions',201,{...draft,fundId:fund.id},'POST',{'Idempotency-Key':randomUUID()}));
  assert.equal((await request('/transactions/'+item.id,200,{...draft,cents:200},'PUT')).cents,200);
  const first = await measure('list',11,()=>request('/transactions'));
  const dashboard = await measure('dashboard',11,()=>request('/dashboard'));
  assert.equal(dashboard.ledger.entries.length,5042);
  assert.equal(dashboard.ledger.entries.find(row=>row.id===item.id).cents,200);
  assert.equal('ownerId' in dashboard.ledger.entries[0],false);
  const plan = await Transaction.find({ownerId:user.id,type:{$in:['income','expense']}})
    .sort({date:-1,_id:-1}).limit(31).explain('executionStats');
  console.log('First page examined',plan.executionStats.totalDocsExamined,'documents');
  assert.equal(dashboard.ledger.funds[0].id,fund.id);
  assert.equal(first.entries.length,30);
  const ids = new Set();
  let page = first;
  let previous = null;
  while (page) {
    for (const row of page.entries) {
      assert(!ids.has(row.id));
      assert(!previous || previous.date > row.date ||
        (previous.date === row.date && previous.id > row.id));
      ids.add(row.id);
      previous = row;
    }
    page = page.nextCursor ? await request('/transactions?limit=100&cursor='+page.nextCursor) : null;
  }
  assert.equal(ids.size,5042);
  await request('/transactions?limit=101',400);
  await request('/transactions?cursor=bad',400);
  const key = { 'Idempotency-Key': randomUUID() };
  const retry = () => request('/transactions',201,draft,'POST',key);
  const [a,b] = await Promise.all([retry(),retry()]);
  assert.equal(a.id,b.id);
  assert.equal(await Transaction.countDocuments(),5043);
  await request('/transactions',409,{...draft,cents:99},'POST',key);
  const foreign = await store.createFund(randomUUID(),'Other');
  await request('/transactions',404,{...draft,fundId:foreign.id});
  await request('/transactions/'+item.id,404,{...draft,fundId:foreign.id},'PUT');
  assert.equal(await store.save(randomUUID(),item.id,draft),null);
  assert.equal(await store.remove(randomUUID(),item.id),false);
  await request('/transactions/'+item.id,204,undefined,'DELETE');
  await request('/transactions',400,{...draft,cents:0});
  await assert.rejects(store.createUser(user.email,randomUUID()),{code:11000});
  const save = store.save;
  store.save = async () => { throw new Error('simulated failure'); };
  await request('/transactions',500,draft);
  store.save = save;
  cookie = '';
  await request('/dashboard',401);
  console.log('Integration checks passed');
} finally {
  server?.close();
  await mongoose.disconnect();
  db.kill();
  await exited;
  await rm(dir,{recursive:true,force:true,maxRetries:3});
}
