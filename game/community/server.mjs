// Node 24. Bind to loopback behind the game's same-origin HTTPS proxy.
// XA_MEMBERS is a private JSON array of {room,member,token} provisioned by
// the operator. Each token is a separate high-entropy invitation. Never
// put the member file or SQLite database inside the static game directory.
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {timingSafeEqual} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {residents} from '../../apps/frontend/public/game/city-households.mjs';

const allowed=new Set(residents());
const validId=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(s);
export function createCommunityServer({file,members,origin,now=Date.now}){
 if(!file||!Array.isArray(members)||!members.length||!origin||new URL(origin).origin!==origin)
  throw Error('Missing community configuration');
 const tokens=new Set();
 const participants=members.map(({member,room,token})=>{
  if(!validId(member)||!validId(room)||typeof token!=='string'||!/^[a-zA-Z0-9_-]{32,128}$/.test(token)||tokens.has(token))
   throw Error('Invalid member configuration');
  tokens.add(token);
  return {member,room,key:Buffer.from(token),count:0,reset:0};
 });
 const db=new DatabaseSync(file);
 db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS memories(
 room TEXT NOT NULL,member TEXT NOT NULL,npc TEXT NOT NULL,day INTEGER NOT NULL,
 attitude INTEGER NOT NULL CHECK(attitude IN(-1,1)), PRIMARY KEY(room,npc,member,day));
 CREATE INDEX IF NOT EXISTS by_day ON memories(day);`);
 const vote=db.prepare('INSERT OR IGNORE INTO memories VALUES(?,?,?,?,?)');
 const query=db.prepare(`SELECT count(DISTINCT member) players,count(*) encounters,
  coalesce(sum(attitude),0) mood FROM memories WHERE room=? AND npc=? AND day BETWEEN ? AND ?`);
 const mine=db.prepare('SELECT attitude FROM memories WHERE room=? AND npc=? AND member=? AND day=?');
 const prune=db.prepare('DELETE FROM memories WHERE day<?');
 let lastDay=-1;
 const server=createServer((req,res)=>{
  function send(status,data){
   res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'private, no-store',
    'X-Content-Type-Options':'nosniff'});
   res.end(JSON.stringify(data));
  }
  try{
   if(req.headers.origin&&req.headers.origin!==origin)return send(403,{});
   if(req.headers['transfer-encoding']||Number(req.headers['content-length']||0)>0)return send(400,{});
   const match=/^\/api\/city-memory\/([a-z0-9-]+)(?:\/(support|oppose))?$/.exec(req.url);
   if(!match||!allowed.has(match[1]))return send(404,{});
   const [,npc,action]=match;
   if(req.method!==(action?'POST':'GET'))return send(405,{});
   const credential=/^Bearer ([A-Za-z0-9_-]{32,128})$/.exec(req.headers.authorization||'');
   if(!credential)return send(401,{});
   const key=Buffer.from(credential[1]);
   const account=participants.find(p=>p.key.length===key.length&&timingSafeEqual(p.key,key));
   if(!account)return send(401,{});
   const t=now(),day=Math.floor(t/86400000);
   if(t>=account.reset){account.reset=t+60000;account.count=0;}
   if(++account.count>40)return send(429,{});
   if(day!==lastDay){prune.run(day-29);lastDay=day;}
   const {member,room}=account;
   if(action)vote.run(room,member,npc,day,action==='support'?1:-1);
   send(200,{...query.get(room,npc,day-29,day),today:mine.get(room,npc,member,day)?.attitude??0});
  }catch{send(500,{});}
 });
 server.on('close',()=>db.close());
 return server;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const {XA_MEMBERS,XA_CITY_DB,XA_CITY_ORIGIN,PORT}=process.env;
 const members=JSON.parse(readFileSync(XA_MEMBERS,'utf8'));
 createCommunityServer({file:XA_CITY_DB,members,origin:XA_CITY_ORIGIN}).listen(Number(PORT||8789),'127.0.0.1');
}
