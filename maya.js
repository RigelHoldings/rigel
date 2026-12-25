/* Maya chat widget: add <script src="/maya.js" defer></script> to any page */
(() => {
  const API = "https://maya.enterprisesrigel.workers.dev";
  const MAX = 10; // questions per conversation
  const HELP = "contactus.html par form bharein ya info@rigelenterprises.in par email karein.";
  const OFFLINE = "Sorry, abhi connect nahi ho pa raha. Please dobara try karein, ya " + HELP;
  const END = "Aage ki help ke liye " + HELP;

  // Page details (never anything the visitor types)
  const path = location.pathname.toLowerCase();
  const file = path.split("/").pop() || "index.html";
  const inPay = path.includes("/payments/");
  const thanks = inPay && file.includes("thankyou");
  const paying = inPay && !thanks && file !== "free.html";
  const phone = /Android|iPhone|iPad|Mobi/i.test(navigator.userAgent) || window.innerWidth <= 768;
  const text_of = (id, d) => document.getElementById(id)?.textContent.trim() || d;
  const step = () => file === "details.html" ? Number(text_of("progress-label", "").match(/Step (\d)/)?.[1] || 0) : 0;

  function payHelp(en) {
    const found = text_of("payment-amount", "");
    const amt = /[1-9]/.test(found) ? found : (en ? "the amount shown on the page" : "page par dikh raha amount");
    const upi = text_of("upi-id", "");
    const id = upi ? ` (${upi})` : "";
    const rent = file === "prime.html" ? (en ? "First agree the property rent with our team, then pay.\n\n" : "Pehle property rent team se tay karein, phir pay karein.\n\n") : "";
    const btn = `"I've successfully made the payment"`;
    if (phone) return rent + (en
      ? `How to pay ${amt}:\n1. Tap Copy to copy the UPI ID${id}.\n2. In GPay, PhonePe, Paytm or BHIM choose "Pay to UPI ID" and paste it.\n3. Type ${amt} yourself and pay.\n4. Come back here. If not redirected automatically, tap ${btn}.\n\nTo scan the QR instead, open this page on another phone or a computer.`
      : `Payment aise karein (${amt}):\n1. Copy dabakar UPI ID copy karein${id}.\n2. GPay, PhonePe, Paytm ya BHIM mein "Pay to UPI ID" chunkar paste karein.\n3. Amount khud ${amt} likhein aur pay karein.\n4. Yahan wapas aayein. Auto-redirect na ho to ${btn} dabayein.\n\nQR scan karna ho to yeh page doosre phone ya computer par kholein.`);
    return rent + (en
      ? `How to pay ${amt}:\n1. Open a UPI app on your phone.\n2. Scan the QR on this page (or pay to the UPI ID${id}).\n3. Check the amount is ${amt} and pay.\n4. If not redirected automatically, click ${btn}.`
      : `Payment aise karein (${amt}):\n1. Phone mein UPI app kholein.\n2. Is page ka QR scan karein (ya UPI ID${id} par bhejein).\n3. Amount ${amt} check karke pay karein.\n4. Auto-redirect na ho to ${btn} dabayein.`);
  }

  // Fixed answers: exact wording, no AI cost, work even after the daily limit
  function fixed(q) {
    const en = !/[\u0900-\u097F]|\b(kaise|kese|kya|hai|karu|karna|kare|karein|mein|nahi|paise|aap|hum|bharosa|kru|keru)\b/i.test(q);
    if (/\b(trust|bharosa|bharosha|vishwas|genuine|fraud|scam|fake|legit)\b/i.test(q))
      return en ? "Rigel has been working for the last 3 years and has a solid customer base."
                : "Rigel pichhle 3 saal se kaam kar raha hai aur hamara solid customer base hai.";
    const other = /refund|return|wapas|vapas|fail|deduct|kat ga|verify|ho ga|kar diya/i.test(q);
    const asksPay = /how.*\bpay|\bpay(ment)?\b.*(kaise|kese|kru|karu|keru|help)|(kaise|kese).*\bpay|paise.*(kaise|kese)|\bqr\b|\bupi\b|scan/i.test(q);
    return paying && asksPay && !other ? payHelp(en) : null;
  }

  const load = (k, d) => { try { return JSON.parse(sessionStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch {} };
  let history = load("maya-chat", []);
  let busy = false;

  // Keep the page's back-to-top button above the chat icon
  const page = document.createElement("style");
  page.textContent = `.back-to-top{right:20px!important;bottom:calc(84px + env(safe-area-inset-bottom,0px))!important}
    @media (max-width:768px){@supports (height:100svh){.back-to-top{top:calc(100svh - 128px)!important;bottom:auto!important}}}`;
  document.head.appendChild(page);

  // Shadow DOM: page CSS and chat CSS cannot break each other
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
<style>
  *{box-sizing:border-box;font-family:"Plus Jakarta Sans",Arial,sans-serif}
  [hidden]{display:none!important}
  button{cursor:pointer;border:0}
  .fab,.tip,.box{position:fixed;right:14px;z-index:1100}
  .fab{bottom:calc(14px + env(safe-area-inset-bottom,0px));width:56px;height:56px;border-radius:50%;background:#172b4d;color:#fff;box-shadow:0 6px 18px rgba(23,43,77,.3);display:grid;place-items:center}
  .tip,.box{bottom:calc(82px + env(safe-area-inset-bottom,0px));background:#fff;color:#263238;border:1px solid #e5e7eb;border-radius:16px;box-shadow:0 8px 28px rgba(23,43,77,.18)}
  .tip{display:flex;align-items:center;gap:4px;padding:6px}
  .tip button{background:none;color:inherit;padding:6px 8px;font-size:14px}
  .box{width:min(360px,calc(100vw - 28px));height:min(500px,calc(100vh - 110px));height:min(500px,calc(100dvh - 110px));display:flex;flex-direction:column;overflow:hidden;z-index:1101}
  header{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:#172b4d;color:#fff;font-weight:700}
  header button{background:none;color:#fff;font-size:24px;line-height:1}
  .log{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f7f8fa}
  .m{max-width:85%;padding:9px 12px;border-radius:12px;font-size:14px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
  .assistant{align-self:flex-start;background:#fff;border:1px solid #e5e7eb}
  .user{align-self:flex-end;background:#172b4d;color:#fff}
  form{display:flex;gap:8px;padding:10px}
  input{flex:1;min-width:0;padding:10px 12px;border:1px solid #d5d9e0;border-radius:10px;font-size:16px}
  form button{background:#e53935;color:#fff;border-radius:10px;padding:0 16px;font-weight:700}
  button:disabled,input:disabled{opacity:.6}
  small{padding:0 12px 8px;color:#566075;font-size:11px;text-align:center}
  .quick{margin:8px 10px 0;padding:8px;border-radius:10px;background:#fff0ef;color:#c62828;font-weight:700}
  .m a{color:inherit;text-decoration:underline}
  .tip{right:80px;bottom:calc(19px + env(safe-area-inset-bottom,0px))}
  /* Mobile: svh does not change when the browser toolbar hides, so the icon does not jump */
  @media (max-width:768px){@supports (height:100svh){
    .fab{top:calc(100svh - 70px);bottom:auto}
    .tip{top:calc(100svh - 65px);bottom:auto}
  }}
</style>
<div class="tip" hidden><button class="ask">👋 Can I help you?</button><button class="no" aria-label="Dismiss">×</button></div>
<div class="box" role="dialog" aria-label="Chat with Maya" hidden>
  <header>Maya<button class="close" aria-label="Close chat">×</button></header>
  <div class="log" aria-live="polite"></div>
  <button class="quick" hidden>How to pay</button>
  <form><input maxlength="500" placeholder="Type your question" aria-label="Your question"><button>Send</button></form>
  <small>Never share OTPs, passwords or bank details here.</small>
</div>
<button class="fab" aria-label="Chat with Maya">
  <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/></svg>
</button>`;

  const $ = s => root.querySelector(s);
  const tip = $(".tip"), box = $(".box"), log = $(".log"), form = $("form"), input = $("input"), send = $("form button");

  // Safe links for page names and Rigel emails (no innerHTML)
  function fill(el, text) {
    el.textContent = "";
    text.split(/([\w.]+@rigelenterprises\.in|\b[a-z]+\.html(?:\?service=[a-z]+)?)/g).forEach((part, n) => {
      if (!(n % 2)) return el.append(part);
      const a = document.createElement("a");
      a.href = part.includes("@") ? "mailto:" + part : "/" + part;
      a.textContent = part;
      el.append(a);
    });
  }
  function show(role, text) {
    const el = document.createElement("div");
    el.className = "m " + role;
    fill(el, text);
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }
  const remember = () => save("maya-chat", history);

  function toggle(open) {
    box.hidden = !open;
    tip.hidden = true;
    save("maya-tip", true);
    if (open) { log.scrollTop = log.scrollHeight; if (window.innerWidth > 768) input.focus(); }
  }

  show("assistant", thanks
    ? "Thank you! Payment verification pending hai. Aap is page ke WhatsApp button se team ko bata sakte hain." + (file === "thankyou.html" ? "" : " Team 48 ghante ke andar contact karegi.")
    : "Hello! Main Maya hoon. Kya main aapki help kar sakti hoon?");
  history.forEach(x => show(x.role, x.content));

  if (paying) {
    $(".quick").hidden = false;
    $(".ask").textContent = "Payment mein help chahiye?";
    $(".quick").onclick = () => { show("user", "How to pay"); show("assistant", payHelp(false)); };
    setTimeout(() => { tip.hidden = true; }, 12000); // don't keep covering the page
  }

  $(".fab").onclick = () => toggle(box.hidden);
  $(".ask").onclick = () => toggle(true);
  $(".close").onclick = () => toggle(false);
  $(".no").onclick = () => { tip.hidden = true; save("maya-tip", true); };
  root.addEventListener("keydown", e => { if (e.key === "Escape") toggle(false); });
  setTimeout(() => { if (box.hidden && (paying || !load("maya-tip", false))) tip.hidden = false; }, 4000);

  form.onsubmit = async e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || busy) return;
    input.value = "";
    show("user", text);
    const ready = fixed(text);
    if (ready) {
      show("assistant", ready);
      history.push({ role: "user", content: text, f: 1 }, { role: "assistant", content: ready, f: 1 });
      return remember();
    }
    const ai = history.filter(x => !x.f);
    if (ai.filter(x => x.role === "user").length >= MAX) return show("assistant", END);
    busy = send.disabled = true;
    const wait = show("assistant", "…");
    const asked = { role: "user", content: text };
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 25000);
    try {
      const res = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...ai.map(({ role, content }) => ({ role, content })), asked], page: file, step: step() }),
        signal: abort.signal
      });
      const { reply } = await res.json();
      fill(wait, reply || OFFLINE);
      if (res.ok && reply) {
        history.push(asked, { role: "assistant", content: reply });
        remember();
      }
    } catch {
      fill(wait, OFFLINE);
      input.value = text; // let the visitor resend
    }
    clearTimeout(timer);
    busy = send.disabled = false;
    log.scrollTop = log.scrollHeight;
  };
})();
