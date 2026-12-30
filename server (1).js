const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const pub=__dirname;
const srv=http.createServer((q,r)=>{
  const glb=q.url==='/models/car.glb', file=path.join(pub,glb?'car.glb':'index.html');
  if(!fs.existsSync(file)){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':glb?'model/gltf-binary':'text/html; charset=utf-8'});
  fs.createReadStream(file).pipe(r);
});
const wss=new WebSocketServer({server:srv,maxPayload:512});
let n=0;
wss.on('connection',ws=>{
  const id=++n;
  const send=m=>wss.clients.forEach(c=>c!==ws&&c.readyState===1&&c.send(JSON.stringify(m)));
  ws.on('error',()=>{});
  ws.on('message',d=>{try{const{x,z,a,best}=JSON.parse(d);if([x,z,a].every(Number.isFinite))send({id,x,z,a,best:+best||0})}catch{}});
  ws.on('close',()=>send({id,bye:1}));
});
srv.listen(process.env.PORT||3000);
