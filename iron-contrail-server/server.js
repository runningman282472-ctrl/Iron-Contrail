// Iron Contrail server: serves the game and relays party, friend and match data
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),{WebSocketServer}=require('ws');
const PORT=process.env.PORT||8080,PUB=path.join(__dirname,'public'),TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript'};
const web=http.createServer((req,res)=>{let p=req.url.split('?')[0];if(p==='/')p='/index.html';
  const file=p==='/net.js'?path.join(__dirname,'net.js'):path.join(PUB,path.normalize(p));
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);return res.end('Not found')}
    if(p==='/index.html')data=String(data).replace('<script src=','<script src="/net.js"></script>\n<script src=');
    res.writeHead(200,{'Content-Type':TYPES[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(data)})});
const rooms=new Map(); // room name -> Map(id -> client)
const wss=new WebSocketServer({server:web,maxPayload:16*1024});
const send=(c,m)=>{if(c.ws.readyState===1&&c.ws.bufferedAmount<1e6)c.ws.send(JSON.stringify(m))};
const okRoom=r=>typeof r==='string'&&/^(|party-\d{4})$/.test(r);
function leave(c,r){const room=rooms.get(r);if(!room||!room.delete(c.id))return;c.in.delete(r);for(const o of room.values())send(o,{t:'gone',r,id:c.id});if(!room.size)rooms.delete(r)}
wss.on('connection',ws=>{const c={ws,id:crypto.randomBytes(6).toString('hex'),in:new Map(),count:0,alive:true};
  send(c,{t:'hello',id:c.id});ws.on('pong',()=>c.alive=true);c.ping=()=>{if(!c.alive)return ws.terminate();c.alive=false;ws.ping()};ws.c=c;
  ws.on('message',raw=>{if(++c.count>80)return; // 80 messages a second at most
    let m;try{m=JSON.parse(raw)}catch{return}if(!m||!okRoom(m.r))return;
    if(m.t==='join'){const room=rooms.get(m.r)||new Map();if(m.r&&room.size>=20&&!room.has(c.id))return send(c,{t:'full',r:m.r});
      rooms.set(m.r,room);room.set(c.id,c);if(!c.in.has(m.r))c.in.set(m.r,{});
      send(c,{t:'state',r:m.r,peers:Object.fromEntries([...room.values()].map(o=>[o.id,o.in.get(m.r)]))});
      for(const o of room.values())if(o!==c)send(o,{t:'p',r:m.r,id:c.id,d:c.in.get(m.r)})}
    else if(m.t==='leave')leave(c,m.r);
    else if(m.t==='p'&&c.in.has(m.r)&&m.d&&typeof m.d==='object'){const mine=c.in.get(m.r);
      for(const[k,v]of Object.entries(m.d))if(!['__proto__','constructor','prototype'].includes(k))mine[k]=v;
      if(JSON.stringify(mine).length>8192)return ws.close(1009);
      for(const o of rooms.get(m.r).values())if(o!==c)send(o,{t:'p',r:m.r,id:c.id,d:m.d})}});
  ws.on('close',()=>{for(const r of[...c.in.keys()])leave(c,r)});ws.on('error',()=>{})});
setInterval(()=>wss.clients.forEach(w=>w.c.count=0),1000).unref();
setInterval(()=>wss.clients.forEach(w=>w.c.ping()),15000).unref();
web.listen(PORT,()=>console.log('Iron Contrail on http://localhost:'+PORT));
