const ALLOWED_ORIGINS = new Set(["https://bizos.vobels.com.ng","https://bizossuite.com","https://www.bizossuite.com","http://localhost:5173","http://localhost:5174"]);
function headers(origin: string) {
  const allowed = ALLOWED_ORIGINS.has(origin) ? origin : "https://bizos.vobels.com.ng";
  return {"Access-Control-Allow-Origin":allowed,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization, X-Client-Info, Apikey","Vary":"Origin","Content-Type":"application/json","Cache-Control":"no-store"};
}
function json(body: unknown,status=200,origin="") { return new Response(JSON.stringify(body),{status,headers:headers(origin)}); }

Deno.serve(async (req: Request) => {
 const origin=req.headers.get("origin")||"";
 if(req.method==="OPTIONS") return new Response(null,{status:204,headers:headers(origin)});
 if(req.method!=="POST") return json({error:"Method not allowed"},405,origin);
 try {
  const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const auth=req.headers.get("Authorization")||"";
  if(!url||!key) return json({error:"Audit service unavailable"},500,origin);
  if(!auth.startsWith("Bearer ")) return json({error:"Authentication required"},401,origin);
  const userRes=await fetch(`${url}/auth/v1/user`,{headers:{apikey:key,Authorization:auth}});
  if(!userRes.ok) return json({error:"Authentication required"},401,origin);
  const user=await userRes.json();
  if(!user?.id) return json({error:"Authentication required"},401,origin);
  const body=await req.json().catch(()=>({}));
  const companyId=typeof body.company_id==="string"?body.company_id:null;
  const documentId=typeof body.document_id==="string"?body.document_id:null;
  const action=typeof body.action==="string"?body.action.trim().slice(0,120):"";
  if(!action) return json({error:"Audit action is required"},400,origin);
  const restHeaders={apikey:key,Authorization:`Bearer ${key}`};
  if(companyId) {
   const [ownerRes,memberRes]=await Promise.all([
    fetch(`${url}/rest/v1/companies?id=eq.${companyId}&founder_id=eq.${user.id}&select=id`,{headers:restHeaders}),
    fetch(`${url}/rest/v1/staff_members?company_id=eq.${companyId}&user_id=eq.${user.id}&select=user_id`,{headers:restHeaders})
   ]);
   const owner=ownerRes.ok?await ownerRes.json():[],member=memberRes.ok?await memberRes.json():[];
   if(!owner?.length&&!member?.length) return json({error:"Company access denied"},403,origin);
  }
  if(documentId) {
   if(!companyId) return json({error:"Company required for document events"},400,origin);
   const docRes=await fetch(`${url}/rest/v1/governance_documents?id=eq.${documentId}&company_id=eq.${companyId}&select=id`,{headers:restHeaders});
   const docs=docRes.ok?await docRes.json():[];
   if(!Array.isArray(docs)||docs.length!==1) return json({error:"Document access denied"},403,origin);
  }
  const metadata=body.metadata&&typeof body.metadata==="object"&&!Array.isArray(body.metadata)?body.metadata:{};
  const details=typeof body.details==="string"?body.details.slice(0,4000):JSON.stringify(body.details??null).slice(0,4000);
  const record={
   company_id:companyId,document_id:documentId,action,event:action,
   actor:typeof user.email==="string"?user.email.slice(0,320):"authenticated_user",
   actor_id:user.id,target:typeof body.target==="string"?body.target.slice(0,300):null,
   details,severity:["info","warning","error","critical"].includes(body.severity)?body.severity:"info",
   metadata,ip_address:req.headers.get("cf-connecting-ip")||req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||null,
   user_agent:req.headers.get("user-agent")||null
  };
  const saved=await fetch(`${url}/rest/v1/audit_logs`,{method:"POST",headers:{...restHeaders,"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify(record)});
  if(!saved.ok){console.error("Audit insert failed",saved.status);return json({error:"Audit record could not be saved"},503,origin);}
  return json({success:true},200,origin);
 } catch(error) {
  console.error("Audit event failed",error);
  return json({error:"Audit service temporarily unavailable"},500,origin);
 }
});
