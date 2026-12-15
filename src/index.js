const PAGE = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Apex Manager</title>
<style>
:root{color-scheme:dark;--bg:#090909;--panel:#151515;--gold:#d8ad55;--muted:#aaa}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:#f5f5f5;font-family:Tahoma,Arial,sans-serif}
.wrap{max-width:950px;margin:32px auto;padding:16px}.brand{color:var(--gold);font-size:28px;font-weight:bold;text-align:center;margin:12px}
.panel{background:var(--panel);border:1px solid #333;border-radius:16px;padding:20px;margin:14px 0}
input,button{font:inherit;border-radius:10px;padding:12px;border:1px solid #444}
input{background:#090909;color:white;width:100%;margin:7px 0}
button{background:var(--gold);color:#17120a;border:0;font-weight:bold;cursor:pointer}
.hidden{display:none}.muted{color:var(--muted);font-size:13px}.row{display:flex;gap:8px;align-items:center}
.row input{flex:1}.online{display:flex;flex-wrap:wrap;gap:8px}.person{background:#222;border-radius:20px;padding:7px 12px}
.dot{color:#6cdb82}.messages{height:52vh;min-height:260px;overflow:auto;background:#0d0d0d;border-radius:12px;padding:12px}
.msg{padding:9px 11px;margin:8px 0;background:#1d1d1d;border-radius:10px;overflow-wrap:anywhere}
.msg b{color:var(--gold)}.error{color:#ff8585;min-height:22px}
@media(max-width:600px){.wrap{margin:8px auto;padding:10px}.panel{padding:14px}}
</style>
</head>
<body><main class="wrap">
<div class="brand">APEX MANAGER</div>
<section id="loginBox" class="panel">
<h3>ورود به Apex Manager</h3>
<input id="username" placeholder="نام کاربری" autocomplete="username">
<input id="password" placeholder="رمز عبور" type="password" autocomplete="current-password">
<button id="loginBtn">ورود</button><div id="loginError" class="error"></div>
</section>
<section id="chatBox" class="hidden">
<div class="panel">
<div class="row" style="justify-content:space-between"><strong>اتاق گفت‌وگو</strong><button id="logoutBtn">خروج</button></div>
<p class="muted">کاربر واردشده: <b id="me"></b></p>
<strong>اعضای آنلاین</strong><div id="online" class="online" style="margin-top:10px"></div>
</div>
<div class="panel">
<div id="messages" class="messages"></div>
<div class="row" style="margin-top:10px"><input id="message" placeholder="پیامت رو بنویس..." maxlength="2000"><button id="sendBtn">ارسال</button></div>
<div id="chatError" class="error"></div>
</div></section>
</main>
<script>
const $=id=>document.getElementById(id);
let socket=null, meName="";
function addMessage(name,text){const box=$("messages"),el=document.createElement("div");el.className="msg";const b=document.createElement("b");b.textContent=name+" : ";const span=document.createElement("span");span.textContent=text;el.append(b,span);box.append(el);box.scrollTop=box.scrollHeight;}
function showChat(name){meName=name;$("me").textContent=name;$("loginBox").classList.add("hidden");$("chatBox").classList.remove("hidden");connect();}
async function api(path,body){const r=await fetch(path,{method:body?"POST":"GET",headers:body?{"Content-Type":"application/json"}:{},body:body?JSON.stringify(body):undefined});const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.error||"خطا در ارتباط");return data;}
async function connect(){try{const info=await api("/api/me");if(!info.ok)throw new Error("لطفاً دوباره وارد شو");meName=info.username;$("me").textContent=meName;const proto=location.protocol==="https:"?"wss:":"ws:";socket=new WebSocket(proto+"//"+location.host+"/api/ws");socket.onmessage=e=>{let d;try{d=JSON.parse(e.data)}catch{return}if(d.type==="message")addMessage(d.username,d.text);if(d.type==="online"){$("online").replaceChildren();d.users.forEach(n=>{const s=document.createElement("span");s.className="person";s.innerHTML='<span class="dot">●</span> ';s.append(document.createTextNode(n));$("online").append(s);});}};socket.onclose=()=>{};socket.onerror=()=>{$("chatError").textContent="اتصال چت برقرار نشد؛ صفحه را تازه‌سازی کن.";};}catch(e){$("chatError").textContent=e.message;}}
async function login(){ $("loginError").textContent="";try{const d=await api("/api/login",{username:$("username").value.trim(),password:$("password").value});showChat(d.username);}catch(e){$("loginError").textContent=e.message;}}
async function logout(){try{await api("/api/logout",{});}catch{}if(socket)socket.close();location.reload();}
function send(){const text=$("message").value.trim();if(!text)return;if(!socket||socket.readyState!==WebSocket.OPEN){$("chatError").textContent="اتصال چت برقرار نیست.";return;}socket.send(JSON.stringify({text}));$("message").value="";}
$("loginBtn").onclick=login;$("logoutBtn").onclick=logout;$("sendBtn").onclick=send;
$("password").addEventListener("keydown",e=>{if(e.key==="Enter")login()});$("message").addEventListener("keydown",e=>{if(e.key==="Enter")send()});
(async()=>{try{const d=await api("/api/me");if(d.ok)showChat(d.username);}catch{}})();
</script></body></html>`;

const encoder = new TextEncoder();
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...headers } });

function b64url(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function fromB64url(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), c => c.charCodeAt(0));
}
async function sign(value, secret) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value))));
}
async function makeSession(username, secret) {
  const payload = b64url(encoder.encode(JSON.stringify({ username, exp: Date.now() + 7 * 86400000 })));
  return payload + "." + await sign(payload, secret);
}
async function readSession(request, secret) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(/(?:^|;\s*)apex_session=([^;]+)/);
  if (!match) return null;
  try {
    const token = decodeURIComponent(match[1]);
    const [payload, signature] = token.split(".");
    if (!payload || !signature || await sign(payload, secret) !== signature) return null;
    const data = JSON.parse(new TextDecoder().decode(fromB64url(payload)));
    if (!data.username || data.exp < Date.now()) return null;
    return data.username;
  } catch { return null; }
}
function cookie(value, maxAge) {
  return `apex_session=${encodeURIComponent(value)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/" && request.method === "GET") return new Response(PAGE, { headers: { "Content-Type": "text/html; charset=utf-8" } });

    if (url.pathname === "/api/login" && request.method === "POST") {
      if (!env.USERS_JSON || !env.SESSION_SECRET) return json({ error: "تنظیمات ورود در Cloudflare کامل نیست." }, 500);
      let body;
      try { body = await request.json(); } catch { return json({ error: "درخواست نامعتبر است." }, 400); }
      let users;
      try { users = JSON.parse(env.USERS_JSON); } catch { return json({ error: "مقدار USERS_JSON معتبر نیست." }, 500); }
      const user = Array.isArray(users) ? users.find(u => u.username === body.username && u.password === body.password) : null;
      if (!user) return json({ error: "نام کاربری یا رمز عبور اشتباه است." }, 401);
      const token = await makeSession(user.username, env.SESSION_SECRET);
      return json({ ok: true, username: user.username }, 200, { "Set-Cookie": cookie(token, 604800) });
    }

    if (url.pathname === "/api/me" && request.method === "GET") {
      const username = await readSession(request, env.SESSION_SECRET || "");
      return username ? json({ ok: true, username }) : json({ ok: false }, 401);
    }

    if (url.pathname === "/api/logout" && request.method === "POST") {
      return json({ ok: true }, 200, { "Set-Cookie": cookie("", 0) });
    }

    if (url.pathname === "/api/ws") {
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return new Response("Expected WebSocket", { status: 426 });
      const username = await readSession(request, env.SESSION_SECRET || "");
      if (!username) return json({ error: "ابتدا وارد شوید." }, 401);
      if (!env.CHAT_ROOMS) return json({ error: "Binding با نام CHAT_ROOMS تنظیم نشده است." }, 500);
      const id = env.CHAT_ROOMS.idFromName("main-room");
      return env.CHAT_ROOMS.get(id).fetch("https://chat-room/connect", {
        headers: { Upgrade: "websocket", "X-Apex-User": username }
      });
    }

    return new Response("Not found", { status: 404 });
  }
};

export class ChatRoom {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.clients = new Map();
    this.history = [];
  }
  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected WebSocket", { status: 426 });
    const username = request.headers.get("X-Apex-User") || "کاربر";
    const pair = new WebSocketPair();
    const client = pair[0], server = pair[1];
    server.accept();
    this.clients.set(server, username);
    server.addEventListener("message", event => this.onMessage(server, event.data));
    server.addEventListener("close", () => { this.clients.delete(server); this.broadcastOnline(); });
    server.addEventListener("error", () => { this.clients.delete(server); this.broadcastOnline(); });
    for (const item of this.history) {
      try { server.send(JSON.stringify({ type: "message", username: item.username, text: item.text })); } catch {}
    }
    this.broadcastOnline();
    return new Response(null, { status: 101, webSocket: client });
  }
  onMessage(sender, raw) {
    let data;
    try { data = JSON.parse(raw); } catch { return; }
    const text = typeof data.text === "string" ? data.text.trim().slice(0, 2000) : "";
    if (!text) return;
    const username = this.clients.get(sender) || "کاربر";
    const item = { type: "message", username, text, time: Date.now() };
    this.history.push(item);
    if (this.history.length > 100) this.history.shift();
    this.broadcast(item);
  }
  broadcast(data) {
    const payload = JSON.stringify(data);
    for (const ws of this.clients.keys()) {
      try { ws.send(payload); } catch { this.clients.delete(ws); }
    }
  }
  broadcastOnline() {
    this.broadcast({ type: "online", users: [...new Set(this.clients.values())] });
  }
}
