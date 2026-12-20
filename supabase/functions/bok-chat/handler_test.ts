import { handle } from "./handler.ts";
const body={id:"test-message-123",sender:0,question:"어떻게 마음을 전할까?",history:[]};
const post=(data:unknown)=>new Request("https://example.invalid",{method:"POST",
  headers:{"content-type":"application/json",authorization:"Bearer test-user"},body:JSON.stringify(data)});
function check(ok:boolean){if(!ok) throw new Error("unexpected result");}
Deno.test("preflight, login and input validation never call the model",async()=>{
  check((await handle(new Request("https://example.invalid",{method:"OPTIONS"}))).status===204);
  check((await handle(new Request("https://example.invalid",{method:"POST"}))).status===401);
  for(const data of [{sender:15},{question:"가".repeat(241)},{history:[1,2,3]},{id:""},{question:"가".repeat(5000)}])
    check((await handle(post({...body,...data}))).status===400);
});
Deno.test("mock-only user verification, budget, free routing and fallback",async()=>{
  const original=globalThis.fetch;
  const get=Deno.env.get;
  let claim=200,allowed=true,result=200;
  const calls:{url:string,init:RequestInit}[]=[];
  try {
    Deno.env.get=(name:string)=>name==="SUPABASE_URL"?"https://example.invalid":"mock";
    globalThis.fetch=(url,init={})=>{
      calls.push({url:String(url),init});
      if(String(url).endsWith("/rpc/bokbok_chat_claim"))return Promise.resolve(Response.json(allowed,{status:claim}));
      return Promise.resolve(Response.json({choices:[{finish_reason:"stop",message:{content:"가볍게 인사해 봐."}}]},{status:result}));
    };
    claim=401;
    check((await handle(post(body))).status===401);
    claim=200; allowed=false;
    check((await handle(post(body))).status===429 && calls.length===2);
    allowed=true;
    const r=await handle(post({...body,model:"paid",email:"ignore",history:[{question:"지난 질문",answer:"지난 답장"}]}));
    check((await r.json()).text==="가볍게 인사해 봐." && calls.length===4);
    const m=JSON.parse(String(calls[3].init.body));
    check(m.model==="openrouter/free" && !m.models && !JSON.stringify(m).includes("ignore") && m.messages.length===4);
    check(m.provider.max_price.prompt===0 && m.provider.max_price.completion===0 && m.provider.max_price.request===0);
    check(m.messages[0].content.includes("연애운 복찌") && m.messages[3].content===body.question);
    for(result of [429,402,500])check((await handle(post(body))).status===(result===429?429:503));
    check(calls.length===10);
    globalThis.fetch=()=>Promise.reject(new Error("offline"));
    check((await handle(post(body))).status===503);
  } finally {globalThis.fetch=original;Deno.env.get=get;}
});
