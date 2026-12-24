const http=require('http');
const {WebSocketServer}=require('ws');
const crypto=require('crypto');
const rooms=new Map();
const server=http.createServer((req,res)=>{if(req.url==='/health'){res.writeHead(200,{'content-type':'application/json'});return res.end(JSON.stringify({ok:true,rooms:rooms.size}));}res.writeHead(404);res.end('Not found');});
const wss=new WebSocketServer({server,path:'/ws'});
function send(ws,msg){if(ws.readyState===1)ws.send(JSON.stringify(msg))}
function broadcast(room,msg){for(const p of room.players.values())send(p.ws,msg)}
function snapshot(room){return [...room.players.values()].map(({ws,...p})=>p)}
wss.on('connection',ws=>{let me=null,room=null;ws.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch{return}
 if(m.type==='join'){const name=String(m.name||'Игрок').slice(0,16),key=String(m.room||'default').replace(/[^\w-]/g,'').slice(0,12)||'default';room=rooms.get(key)||{players:new Map};rooms.set(key,room);me={id:crypto.randomUUID(),name,x:0,y:0,z:0,yaw:0,ws};room.players.set(me.id,me);send(ws,{type:'welcome',id:me.id});broadcast(room,{type:'players',players:snapshot(room)});return}
 if(!room||!me)return;
 if(m.type==='state')Object.assign(me,{x:Number(m.x)||0,y:Number(m.y)||0,z:Number(m.z)||0,yaw:Number(m.yaw)||0});
 if(m.type==='chat'){const text=String(m.text||'').trim().slice(0,120);if(text)broadcast(room,{type:'chat',name:me.name,text})}
 if(m.type==='ping')send(ws,{type:'pong'});
 if(m.type==='state')broadcast(room,{type:'players',players:snapshot(room)});
 });ws.on('close',()=>{if(room&&me){room.players.delete(me.id);broadcast(room,{type:'players',players:snapshot(room)});if(!room.players.size)rooms.delete([...rooms].find(([,v])=>v===room)?.[0])}})});
server.listen(process.env.PORT||8080,()=>console.log('online server on '+(process.env.PORT||8080)));
