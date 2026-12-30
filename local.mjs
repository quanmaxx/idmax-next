import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {source} from './build.mjs'
export const worker=async hosted=>(await import('data:text/javascript;base64,'+Buffer.from(source(hosted)).toString('base64'))).default
export function bucket(dir){
 const obj=k=>{if(!/^[a-zA-Z0-9./_-]+$/.test(k)||k.includes('..'))throw Error('key');let f=path.join(dir,k);if(!fs.existsSync(f))return null
 let body=fs.readFileSync(f);return {body,etag:createHash('sha256').update(body).digest('hex'),json:()=>JSON.parse(body)}}
 return {get:obj,put(k,d,opts={}){let old=obj(k),c=opts.onlyIf;if(c&&(c.etagMatches?c.etagMatches!==old?.etag:!!old))return null
 const f=path.join(dir,k);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f+'.tmp',typeof d==='string'?d:Buffer.from(d));fs.renameSync(f+'.tmp',f);return obj(k)},delete(k){if(obj(k))fs.unlinkSync(path.join(dir,k))}}
}
export const assets={fetch(req){let f=new URL(req.url).pathname;let type={js:'text/javascript',css:'text/css',jpg:'image/jpeg',png:'image/png',webm:'video/webm',mp4:'video/mp4',svg:'image/svg+xml',woff:'font/woff',webp:'image/webp'}[f.split('.').pop()]
 return fs.existsSync('web/public'+f)?new Response(fs.readFileSync('web/public'+f),{headers:{'content-type':type}}):new Response('404',{status:404})}}
