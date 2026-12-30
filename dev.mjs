import http from 'node:http'
import fs from 'node:fs'
import {randomBytes} from 'node:crypto'
import {bucket,assets,worker} from './local.mjs'
const app=await worker(false)
const b=bucket('.local');const env={BUCKET:b,ASSETS:assets,OWNER_EMAIL:process.env.OWNER_EMAIL||"owner@example.org",SETUP_KEY:randomBytes(24).toString('hex')}
if(!b.get('auth/accounts'))console.log('Mã khởi tạo trên máy cá nhân:',env.SETUP_KEY)
http.createServer(async(req,res)=>{
 try{
 const raw=[];for await(let b of req)raw.push(b)
 const url='http://'+req.headers.host+req.url
 const r=await app.fetch(new Request(url,{method:req.method,headers:req.headers,body:raw.length?Buffer.concat(raw):undefined}),env)
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
 }catch{res.writeHead(500);res.end()}
}).listen(Number(process.env.PORT||(process.argv.includes("--port")?process.argv[process.argv.indexOf("--port")+1]:4173)),'127.0.0.1',()=>console.log('http://127.0.0.1:'+(process.env.PORT||(process.argv.includes("--port")?process.argv[process.argv.indexOf("--port")+1]:4173))))
