const DEFAULT_CONFIG = {
  brandName: "TikSavePro",
  features: { photo: true, mp3: true },
  adsEnabled: true,
  adDirectUrl: "",
  adTexts: { ad3: "⚡ Download Kecepatan Penuh Tanpa Batas (Klik Sponsor)" },
  adCodes: { headScript: "", socialPopCode: "", ad1Code: "", ad2Code: "", ad4Code: "" }
};
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
const readJson = async request => { try { return await request.json(); } catch { return {}; } };
const getConfig = async env => {
  if (!env.TIKSAVE_KV) return DEFAULT_CONFIG;
  return await env.TIKSAVE_KV.get("public:config", "json") || DEFAULT_CONFIG;
};
const putCounter = async (env, key) => {
  if (!env.TIKSAVE_KV) return;
  const n = Number(await env.TIKSAVE_KV.get(key) || 0) + 1;
  await env.TIKSAVE_KV.put(key, String(n));
};
const getCounter = async (env, key) => Number(env.TIKSAVE_KV ? await env.TIKSAVE_KV.get(key) : 0) || 0;
const base64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/=/g,"").replaceAll("+","-").replaceAll("/","_");
async function sign(value, secret) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), {name:"HMAC",hash:"SHA-256"}, false, ["sign"]);
  return base64url(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}
async function validAdmin(request, env) {
  const token = (request.headers.get("Authorization") || "").replace(/^Bearer\\s+/i,"");
  if (!token || !env.ADMIN_SESSION_SECRET) return false;
  const [exp, sig] = token.split(".");
  if (!exp || Number(exp) < Date.now() || !sig) return false;
  return (await sign(exp, env.ADMIN_SESSION_SECRET)) === sig;
}
async function rateLimit(request, env) {
  if (!env.TIKSAVE_KV) return true;
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const minute = Math.floor(Date.now()/60000);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));
  const key = "rate:" + base64url(digest).slice(0,22) + ":" + minute;
  const count = Number(await env.TIKSAVE_KV.get(key) || 0);
  if (count >= 15) return false;
  await env.TIKSAVE_KV.put(key, String(count+1), { expirationTtl: 120 });
  return true;
}
async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (request.method === "OPTIONS") return new Response(null,{status:204,headers:{"Allow":"GET,POST,PUT,OPTIONS"}});
  if (path === "/api/health" && request.method === "GET") return json({ok:true,service:"TikSavePro API",provider:"TikWM"});
  if (path === "/api/config" && request.method === "GET") return json(await getConfig(env));
  if (path === "/api/event" && request.method === "POST") {
    const body = await readJson(request);
    if (body.event === "visit") await putCounter(env,"stats:visits");
    if (body.event === "extract") await putCounter(env,"stats:extracts");
    return json({ok:true});
  }
  if (path === "/api/extract" && request.method === "POST") {
    if (!(await rateLimit(request,env))) return json({error:"Terlalu banyak permintaan. Coba lagi satu menit."},429);
    const body = await readJson(request);
    let input;
    try { input = new URL(String(body.url || "")); } catch { return json({error:"URL TikTok tidak valid."},400); }
    if (input.protocol !== "https:" || !(input.hostname === "tiktok.com" || input.hostname.endsWith(".tiktok.com"))) return json({error:"Gunakan tautan resmi https://www.tiktok.com."},400);
    const upstream = new URL(env.TIKWM_API_URL || "https://www.tikwm.com/api/");
    upstream.searchParams.set("url",input.href);
    upstream.searchParams.set("hd","1");
    try {
      const response = await fetch(upstream.toString(), {headers:{"Accept":"application/json","User-Agent":"TikSavePro/1.0"}});
      if (!response.ok) return json({error:"Layanan ekstraksi sedang tidak tersedia. Coba kembali."},502);
      const data = await response.json();
      if (data.code !== 0 || !data.data) return json({error:data.msg || "Media tidak ditemukan atau akun bersifat privat."},422);
      return json(data);
    } catch { return json({error:"Tidak dapat menghubungi layanan TikTok saat ini."},502); }
  }
  if (path === "/api/admin/login" && request.method === "POST") {
    if (!(await rateLimit(request,env))) return json({error:"Terlalu banyak percobaan login. Coba lagi satu menit."},429);
    const body = await readJson(request);
    if (!env.ADMIN_PIN || !env.ADMIN_SESSION_SECRET) return json({error:"Admin belum dikonfigurasi. Atur ADMIN_PIN dan ADMIN_SESSION_SECRET di Cloudflare."},503);
    if (String(body.pin || "") !== env.ADMIN_PIN) return json({error:"PIN tidak valid."},401);
    const exp = String(Date.now()+12*60*60*1000);
    return json({token:exp+"."+await sign(exp,env.ADMIN_SESSION_SECRET)});
  }
  if (path.startsWith("/api/admin/")) {
    if (!(await validAdmin(request,env))) return json({error:"Sesi admin tidak valid atau kedaluwarsa."},401);
    if (path === "/api/admin/config" && request.method === "GET") return json(await getConfig(env));
    if (path === "/api/admin/config" && request.method === "PUT") {
      if (!env.TIKSAVE_KV) return json({error:"Binding TIKSAVE_KV belum dipasang."},503);
      const body = await readJson(request);
      const cfg = {
        brandName: String(body.brandName || "TikSavePro").slice(0,60),
        features: {photo:body.features?.photo !== false, mp3:body.features?.mp3 !== false},
        adsEnabled: body.adsEnabled !== false,
        adDirectUrl: /^https:\/\//i.test(body.adDirectUrl || "") ? String(body.adDirectUrl).slice(0,1000) : "",
        adTexts: {ad3:String(body.adTexts?.ad3 || "").slice(0,180)},
        adCodes: Object.fromEntries(["headScript","socialPopCode","ad1Code","ad2Code","ad4Code"].map(k=>[k,String(body.adCodes?.[k]||"").slice(0,12000)]))
      };
      await env.TIKSAVE_KV.put("public:config",JSON.stringify(cfg));
      return json({ok:true});
    }
    if (path === "/api/admin/stats" && request.method === "GET") return json({visits:await getCounter(env,"stats:visits"),extracts:await getCounter(env,"stats:extracts")});
  }
  return json({error:"Endpoint tidak ditemukan."},404);
}
export async function onRequest({request,env,next}) {
  if (new URL(request.url).pathname.startsWith("/api/")) return handleApi(request,env);
  return next();
}
