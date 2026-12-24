// Vercel Node adapter for the shared API. All provider keys are server-side.
import worker from '../cloudflare/worker.js';
export default async function handler(req,res){
 try{
  const origin='https://ram-agro-ai-app.vercel.app';
  const url=new URL(req.url,origin);
  const route=String(req.query?.route||url.searchParams.get('route')||'');
  if(route){url.pathname='/api/'+route.replace(/^\/+/, '');url.searchParams.delete('route')}
  const headers=new Headers();
  for(const [k,v] of Object.entries(req.headers||{}))if(v!=null)headers.set(k,Array.isArray(v)?v.join(','):String(v));
  const body=['GET','HEAD','OPTIONS'].includes(req.method)?undefined:typeof req.body==='string'?req.body:JSON.stringify(req.body||{});
  const response=await worker.fetch(new Request(url,{method:req.method,headers,body}),process.env);
  for(const [k,v] of response.headers)res.setHeader(k,v);
  res.status(response.status).send(await response.text());
 }catch{res.status(503).json({ok:false,error:'Service unavailable'})}
}
