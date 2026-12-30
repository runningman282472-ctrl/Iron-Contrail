// Stands in for Claude's room feature: window.claude.use('room') backed by our server
(()=>{if(window.claude&&window.claude.use)return;
const url=(location.protocol==='https:'?'wss://':'ws://')+location.host,rooms=new Map();let ws,me='',ready;
const send=m=>{if(ws.readyState===1)ws.send(JSON.stringify(m))};
function connect(){return new Promise(done=>{ws=new WebSocket(url);
  ws.onmessage=e=>{const m=JSON.parse(e.data);
    if(m.t==='hello'){me=m.id;for(const[r,room]of rooms){room.others.clear();send({t:'join',r});send({t:'p',r,d:room.mine})}return done()}
    const room=rooms.get(m.r);if(!room)return;
    if(m.t==='state'){for(const[id,d]of Object.entries(m.peers))if(id!==me)room.others.set(id,d);room.joined&&room.joined()}
    else if(m.t==='p')room.others.set(m.id,{...room.others.get(m.id),...m.d});
    else if(m.t==='gone')room.others.delete(m.id);
    else if(m.t==='full')room.failed&&room.failed(new Error('Party is full'))};
  ws.onclose=()=>setTimeout(connect,1500)})}
function handle(r){const room={mine:{},others:new Map()};rooms.set(r,room);
  return{room,api:{
    presence:async patch=>{Object.assign(room.mine,JSON.parse(JSON.stringify(patch)));send({t:'p',r,d:patch})},
    peers:()=>[{peer:me,sameTab:true,kind:'viewer',presence:room.mine},...[...room.others].map(([peer,presence])=>({peer,sameTab:false,kind:'viewer',presence}))],
    leave:async()=>{send({t:'leave',r});rooms.delete(r)},
    join:async name=>{const h=handle(name);await new Promise((ok,no)=>{h.room.joined=ok;h.room.failed=no;send({t:'join',r:name});setTimeout(()=>no(new Error('Timed out')),6000)});return h.api}}}}
window.claude={use:async()=>{const lobby=handle('');ready=ready||connect();await ready;send({t:'join',r:''});return lobby.api}};
})();
