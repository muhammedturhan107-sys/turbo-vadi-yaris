const http=require('http'),fs=require('fs'),{WebSocketServer}=require('ws');
const D=__dirname,glbs=()=>fs.readdirSync(D).filter(f=>/\.glb$/i.test(f));
const srv=http.createServer((q,r)=>{
  let u='';try{u=decodeURIComponent(q.url.split('?')[0].slice(1))}catch{}
  if(u==='list'){r.writeHead(200,{'content-type':'application/json'});return r.end(JSON.stringify(glbs()))}
  const g=glbs().includes(u);
  r.writeHead(200,g?{'content-type':'model/gltf-binary','cache-control':'max-age=86400'}:{'content-type':'text/html; charset=utf-8'});
  fs.createReadStream(D+'/'+(g?u:'index.html')).pipe(r);
});
const rooms=new Map(),wss=new WebSocketServer({server:srv,maxPayload:512});
wss.on('connection',ws=>{
  let room,code;const out=m=>ws.send(JSON.stringify(m));
  const peer=m=>room?.forEach(c=>c!==ws&&c.readyState===1&&c.send(JSON.stringify(m)));
  ws.on('error',()=>{});
  ws.on('message',d=>{try{const m=JSON.parse(d);
    if((m.t==='make'||m.t==='join')&&!room){
      if(m.t==='make'){do code=String(1000+Math.random()*9000|0);while(rooms.has(code));rooms.set(code,new Set())}else code=String(m.code);
      const r=rooms.get(code);
      if(!r||r.size>1)return out({t:'err',msg:r?'Oda dolu':'Oda bulunamadı'});
      (room=r).add(ws);out({t:'room',code,n:r.size});
      if(r.size===2)r.forEach(c=>c.send('{"t":"start"}'));
    }else if(m.t==='pos'&&[m.x,m.z,m.a].every(Number.isFinite))peer({t:'pos',x:m.x,z:m.z,a:m.a,p:+m.p||0,car:String(m.car),col:String(m.col)});
  }catch{}});
  ws.on('close',()=>{if(!room)return;room.delete(ws);peer({t:'bye'});if(!room.size)rooms.delete(code)});
});
srv.listen(process.env.PORT||3000);
