"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const dir = __dirname, html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
let pass = 0; function ok(name, cond) { assert(cond, name); pass++; console.log("ok - " + name); }

// Extract scripts; syntax-check all, run pure-logic script in a sandbox with module stub
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
ok("two script blocks", scripts.length === 2);
scripts.forEach((s, i) => { new vm.Script(s); pass++; console.log("ok - script " + i + " syntax"); });
const sandbox = { module: { exports: {} }, console };
vm.createContext(sandbox); vm.runInContext(scripts[0], sandbox);
const L = sandbox.module.exports;
ok("pure logic exported", L && typeof L.settleBet === "function");

// Sections / nav completeness
const sections = ["lobby","games","arena","chat","cashier","simcashier","giftcards","bonuses","rewards","giveaways","receipts","currencies","vault","account","ads","status","vectors","api","explorer","help","legal"];
sections.forEach(id => ok("section #" + id, html.includes('id="' + id + '"')));
ok("21 sections", sections.length === 21);

// Game catalog: 23, unique names/routes, required engines present
ok("23 games", L.GAMES.length === 23);
ok("unique game names", new Set(L.GAMES.map(g => g[0])).size === 23);
ok("unique game routes", new Set(L.GAMES.map(g => g[1])).size === 23);
["Crash","Mines","Dice","Limbo","Keno","Plinko","HiLo","Slots","Lucky Wheel","Blackjack","Roulette","Baccarat","Video Poker","Chests","Poker","Sportsbook","Dice Duels"]
  .forEach(n => ok("game present: " + n, L.GAMES.some(g => g[0] === n)));
ok("13 currencies", L.CURRENCIES.length === 13);
["OSRS GP","RS3 GP","BTC","ETH","USDT","USDC"].forEach(c => ok("currency " + c, L.CURRENCIES.some(x => x[0] === c)));

// Sim calculations
ok("clampBet caps at balance", L.clampBet(99999, 100) === 100);
ok("clampBet rejects zero/negative", L.clampBet(0, 100) === 0 && L.clampBet(-5, 100) === 0);
ok("crashPoint instant crash band", L.crashPoint(0.005) === 1);
ok("crashPoint grows", L.crashPoint(0.9) > L.crashPoint(0.5) && L.crashPoint(0.5) >= 1.9);
ok("minesMultiplier increases with reveals", L.minesMultiplier(3, 5) > L.minesMultiplier(3, 1) && L.minesMultiplier(3, 1) > 1);
ok("diceMultiplier 50 -> 1.98", L.diceMultiplier(50) === 1.98);
ok("limboChance 2x ~49.5", Math.abs(L.limboChance(2) - 49.5) < 0.01);
const q = L.quoteCalc(100, 2, 50); ok("quoteCalc fee/net/units", q.fee === 2 && q.net === 98 && q.units === 1.96);
ok("convert BTC->USDT sim", L.convert(1, 97000, 1) === 97000);
ok("rakeback", L.rakeback(50000, 4) === 2000);
ok("vipTier ladder", L.vipTier(0) === "Bronze" && L.vipTier(100000) === "Silver" && L.vipTier(1e7) === "Diamond");
ok("hashSim deterministic + seed-sensitive", L.hashSim("a") === L.hashSim("a") && L.hashSim("a") !== L.hashSim("b"));
ok("rollSim in range + deterministic", L.rollSim("s","c",1) === L.rollSim("s","c",1) && L.rollSim("s","c",1) >= 0 && L.rollSim("s","c",1) < 10000);

// Balance / history / receipts
const st = { balance: 1000, history: [], receipts: [], seq: 0, wagered: 0 };
ok("applyBalance add", L.applyBalance(st, 500, "test").ok && st.balance === 1500 && st.history.length === 1);
ok("applyBalance refuses overdraft", !L.applyBalance(st, -99999, "test").ok && st.balance === 1500);
const win = L.settleBet(st, 100, 2, "Dice"); ok("settleBet win", win.ok && win.payout === 200 && win.profit === 100 && st.balance === 1600 && st.wagered === 100);
const lose = L.settleBet(st, 100, 0, "Dice"); ok("settleBet loss", lose.payout === 0 && lose.profit === -100 && st.balance === 1500);
ok("history recorded", st.history.length === 3 && st.history[0].balance === 1500);
const rec = L.makeReceipt(st, "Cashier", "SIM-ORD test", 100);
ok("receipt watermarked + sequenced", rec.watermark === "SIMULATION" && rec.id === "SIM-RCPT-00001" && st.receipts.length === 1);

// Chat escape logic: user markup must become inert text
const evil = '<img src=x onerror="alert(1)"><script>alert(2)<\/script>';
const esc = L.escapeText(evil);
ok("escapeText neutralises markup", !esc.includes("<img") && !esc.includes("<script") && esc.includes("&lt;img"));
ok("escapeText quotes/ampersand", L.escapeText(`a&"b'c`) === "a&amp;&quot;b&#39;c");
ok("chat renders via textContent", html.includes("function addChat") && /el\("div",null,text\)/.test(html));

// Forbidden patterns / hard limits
const forbidden = [
  ["innerHTML", /innerHTML/], ["fetch call", /\bfetch\s*\(/], ["XMLHttpRequest", /XMLHttpRequest/],
  ["WebSocket", /WebSocket/], ["sessionStorage", /sessionStorage/],
  ["external script", /<script[^>]+src=/i],
["eval", /\beval\s*\(/],
  ["document.write", /document\.write/], ["cookie access", /document\.cookie/],
];
forbidden.forEach(([name, re]) => ok("forbidden absent: " + name, !re.test(html)));
ok("no form element", !/<form[\s>]/i.test(html));
ok("CSP default-src none", html.includes("default-src 'none'"));
ok("simulation labelled", (html.match(/SIMULATION|simulated/gi) || []).length > 40);
ok("fake address labelled", html.includes("DO-NOT-SEND-FUNDS"));
ok("handoff runehall.com", html.includes("https://runehall.com/"));
ok("handoff rh420.xyz", html.includes("https://rh420.xyz/"));
ok("receipt watermark in UI", html.includes('el("div","wm","SIMULATION")'));
ok("accessible: skip link + aria-live", html.includes('class="skip"') && html.includes("aria-live"));
ok("responsive viewport + media query", html.includes("width=device-width") && html.includes("@media(max-width:640px)"));
ok("no leaked-field vocabulary", !/affiliate_commission|poker_balance|is_banned|vip_level|bonus_flag/.test(html));

// --- Defensive Vectors ---
ok("77 vectors", L.VECTORS.length === 77);
const vecCats = [...new Set(L.VECTORS.map(v => v[0]))];
ok("10 vector categories", vecCats.length === 10);
["Auth/Token","Chat/XSS","CORS/Headers","Admin/Nova","Money/Cashier","Games/Fairness","API/Relay/Workers","DNS/TLS/CDN/Third Parties","Social/Phishing","Logging/Monitoring"]
  .forEach(c => ok("vector category " + c, vecCats.includes(c)));
const vecStatus = L.VECTORS.reduce((a,v)=>(a[v[1]]=(a[v[1]]||0)+1,a),{});
ok("vector statuses proven20/candidate21/untested19/closed17",
  vecStatus.proven===20 && vecStatus.candidate===21 && vecStatus.untested===19 && vecStatus.closed===17);
ok("every vector has impact/action/known section", L.VECTORS.every(v =>
  v.length===6 && v[2] && v[3].length>20 && v[4].length>10 && sections.includes(v[5])));
ok("chat leak vector proven", L.VECTORS.some(v => v[1]==="proven" && /Chat feed returns full user objects/.test(v[2])));
ok("relay CORS vector closed rh420-only", L.VECTORS.some(v => v[1]==="closed" && /Relay wildcard CORS fixed/.test(v[2])));
ok("hardened relay not deployed candidate", L.VECTORS.some(v => v[1]==="candidate" && /Hardened relay built, NOT deployed/.test(v[2])));
ok("stored chat markup candidate not proven", L.VECTORS.some(v => v[1]==="candidate" && /Stored chat markup/.test(v[2])));
ok("filterVectors category+status", L.filterVectors(L.VECTORS,"","Chat/XSS","proven").length===3);
ok("filterVectors search", L.filterVectors(L.VECTORS,"captcha","","").length>=3);
ok("vectors UI filters present", ["vecSearch","vecCat","vecStatus","vecGrid","vecCounts"].every(id=>html.includes('id="'+id+'"')));

// --- Cashier parity (structural: one shared renderer) ---
ok("shared buildCashier renderer", html.includes("function buildCashier(kind,mountId)"));
ok("both cashiers built by same renderer",
  html.includes('buildCashier("real","cashierMount")') && html.includes('buildCashier("sim","simCashierMount")'));
ok("cashier mounts only (no duplicate static forms)",
  html.includes('<div id="cashierMount">') && html.includes('<div id="simCashierMount">'));
["1 Sign in","2 Pick a method","3 Create it","4 Check balance"].forEach((s,i)=>
  ok("cashier step "+s, L.CASH_STEPS[i]===s && html.includes('"'+s+'"')));
ok("documented crypto order", L.CASH_CRYPTO.map(c=>c[0]).join(",")==="BTC,ETH,LTC,USDT,USDC,SOL,XRP,DOGE,BCH,TRX");
ok("documented network codes", L.NETWORKS.map(n=>n[1]).join(",")==="native,ERC20,TRC20,BEP20,lightning");
ok("order history fields", L.CASH_ORDER_FIELDS.join(",")==="id,type,currency,network,amount,fee,net,units,status,created,destination");
["Load balance — four steps","Sign in — RuneHall account","Deposit — crypto","My crypto orders","Withdraw — crypto",
 "Gold — buy / sell orders","My gold orders","Redeem — Kinguin gift card","Orders & history","Cashier history",
 "Get my deposit address →","Create gold order →","Redeem gift card →","Create withdrawal →",
 "Withdraw in the Bank frame →","Redeem in the Bank frame →","✓ Step 4 — check my balance","↻ Refresh balance"]
  .forEach(t=>ok("cashier label: "+t, html.split(t).length-1>=1));
ok("cashier labels defined once (shared, not duplicated)",
  (html.match(/Deposit — crypto/g)||[]).length===1 && (html.match(/Withdraw — crypto/g)||[]).length===1);
ok("validate: sign-in first", L.validateCashier("sim","deposit",{signedIn:false,amount:50}).msg==="Sign in first — step 1");
ok("validate: withdraw needs amount+address",
  L.validateCashier("sim","withdraw",{signedIn:true,amount:0,destination:""}).msg==="Enter an amount and a destination address");
ok("validate: gift needs code", L.validateCashier("sim","gift",{signedIn:true,code:""}).msg==="Enter your gift card code");
ok("validate: real gift code refused", /Do not enter a real gift card code/.test(
  L.validateCashier("real","gift",{signedIn:true,code:"REAL-123"}).msg));
ok("validate: sim gift code ok / bad code refused",
  L.validateCashier("sim","gift",{signedIn:true,code:"SIM-GIFT-1000"}).ok &&
  !L.validateCashier("sim","gift",{signedIn:true,code:"NOPE"}).ok);
ok("validate: amount > 0", L.validateCashier("real","gold",{signedIn:true,amount:0}).msg==="Enter an amount greater than 0");
ok("fee schedule", L.feeFor("Crypto deposit")===0.5 && L.feeFor("Crypto withdraw")===1.5 &&
  L.feeFor("Gold order")===2 && L.feeFor("Gift card redeem")===0);
ok("real cashier handoff + no fake address in real branch",
  html.includes("Deposit address is created on runehall.com") && html.includes("HANDOFF-"));
ok("sim fake address labelled", html.includes("Fake sim deposit address (do not send real crypto)"));
ok("captcha fallback documented both", html.includes("Withdrawals ask for a captcha on RuneHall") &&
  html.includes("Redemption sometimes asks for a captcha"));

// --- Asset/API Explorer ---
ok("1276 explorer entries", L.EXPLORER.length === 1276);
const byCat = L.EXPLORER.reduce((a,e)=>(a[e[0]]=(a[e[0]]||0)+1,a),{});
ok("explorer by category", byCat["Host"]===77 && byCat["Admin/Nova"]===16 && byCat["Asset file"]===623 &&
  byCat["Capability"]===33 && byCat["Gateway"]===27 && byCat["Social"]===9 && byCat["Money"]===62 &&
  byCat["Auth"]===14 && byCat["Chat"]===20 && byCat["Games"]===153 && byCat["API"]===122 &&
  byCat["App route"]===42 && byCat["Realtime"]===11 && byCat["Worker"]===67);
const bySrc = L.EXPLORER.reduce((a,e)=>(a[e[6]]=(a[e[6]]||0)+1,a),{});
ok("explorer by source/date", bySrc["estate 2026-12-05"]===207 &&
  bySrc["estate 2026-12-05 + endpoints 2026-12-08"]===442 &&
  bySrc["frontend manifest 2026-12-08"]===593 && bySrc["consolidated 2026-12-09"]===33 &&
  bySrc["endpoints 2026-12-08"]===1);
ok("manifest 230 text + 363 binary", L.EXPLORER.filter(e=>e[6]==="frontend manifest 2026-12-08"&&/^text file/.test(e[7])).length===230 &&
  L.EXPLORER.filter(e=>e[6]==="frontend manifest 2026-12-08"&&/^binary file/.test(e[7])).length===363);
ok("45 named Workers inventoried", L.EXPLORER.filter(e=>e[0]==="Worker"&&e[1]==="(Cloudflare account)").length===45);
ok("explorer deduped (unique cat/host/method/path/source rows)",
  new Set(L.EXPLORER.map(e=>e.join("|"))).size===L.EXPLORER.length);
ok("filterExplorer admin/nova", L.filterExplorer(L.EXPLORER,{cat:"Admin/Nova"}).length===16);
ok("filterExplorer host+method", L.filterExplorer(L.EXPLORER,{host:"api.rh420.xyz",method:"POST"}).length>10);
ok("filterExplorer search chat endpoint", L.filterExplorer(L.EXPLORER,{search:"/api/chat"}).length>=1);
ok("explorer UI filters present", ["expSearch","expCat","expHost","expMethod","expRisk","expStatus","expList","expCounts","expMore","expPresets","expAnalysis"]
  .every(id=>html.includes('id="'+id+'"')));
const eaAll=L.analyzeEndpoints(L.EXPLORER,L.VECTORS,{});
ok("analyzeEndpoints totals", eaAll.total===1276 && eaAll.risks.HIGH===135 && eaAll.writeCount>80 && eaAll.sensitiveCount===92);
const eaChat=L.analyzeEndpoints(L.filterExplorer(L.EXPLORER,{search:"/api/chat"}),L.VECTORS,{search:"/api/chat"});
ok("analyzeEndpoints cross-references vectors", eaChat.relatedVectors.length>=1);
const posture=L.summarizeHostPosture(L.EXPLORER);
ok("summarizeHostPosture key hosts", posture.length===8 && posture.some(p=>p.host==="runehall.com"&&p.total>0) && posture.some(p=>p.host==="api.rh420.xyz"&&p.total>0));
ok("explorer admin warning, no probing", html.includes("Inventory/warning only — do not probe from this page") &&
  html.includes("zero network calls"));
ok("discord invite codes withheld", !/discord\.gg\/[A-Za-z0-9]{4,}/.test(html));
ok("api console allowlisted + warnings", html.includes("API Console (allowlisted, status only)") &&
  html.includes("not probed from this page"));
ok("page under 250KB for KV chunks", Buffer.byteLength(html,"utf8") < 250000);


// --- RuneHall visual parity skin ---
["#0f212e","#213743","#1a2c38","#2f4553","#b1bad3","#ffc84b"].forEach(c=>ok("palette "+c, html.includes(c)));
ok("no purple dashboard accent", !html.includes("#7c5cff") && !html.includes("#2a2140"));
ok("left casino sidebar", html.includes("nav#mainNav{position:fixed;left:0"));
ok("right chat rail desktop", html.includes("#chat{position:fixed;right:0"));
ok("mobile bottom nav", html.includes('class="bottomnav"') && html.includes(".bottomnav{display:flex"));
ok("top Bank affordance", html.includes('id="bankTop"') && html.includes("🏦 Bank"));
ok("promo slider banners", (html.match(/rh-(quests|challenges|sports-dec26|hacksaw|pragmatic|poker-crypto|free-spins|join-discord)\./g)||[]).length>=8 && html.includes("sports-common-2026-1.png"));
ok("game tile images hashed rh420 assets", !html.includes("assets/images/tiles/new/") && html.includes("crash.3d1b774f.webp") && html.includes('im.loading="lazy"'));
ok("img CSP rh420+cdn only", html.includes("img-src https://rh420.xyz https://cdn.runehall.com data:"));


// --- Actual compiled-source parity (index.19892773.css / index.9286c4b4.js) ---
[".rh-input{",".rh-btn-primary{",".rh-btn-lg{","rgb(255 200 75)","rgb(7 20 29)","rgb(26 44 56)"].forEach(c=>ok("compiled class/value "+c, html.includes(c)));
["Email or username","you@example.com or username","Pick a username","Create account","Already have an account?","Deposit Methods","Cryptocurrency","RS Gold","Promo Code","Amount to lock","Sign in to manage your account"].forEach(c=>ok("source label "+c, html.includes(c)));
ok("auth local inputs enabled", html.includes('id="loginPassword"') && html.includes('id="regPassword"'));

// --- Homepage images/logos + ?view=auth parity ---
["logo.3ddd85b6.png","favicon-32x32.png","favicon-16x16.png","apple-touch-icon.png","safari-pinned-tab.svg","Kanit","Lunasima","Rubik"].forEach(c=>ok("logo/font "+c, html.includes(c)));
ok("actual logo image header+footer+auth", (html.match(/logo\.3ddd85b6\.png/g)||[]).length>=3);
const tileFiles=["crash.3d1b774f","classic-crash.f7ed66a4","mines.ef39c5f3","dice.a8c0b340","limbo.93a26d46","keno.754c9e9e","plinko.fcfb6fd0","hilo.7fefb968","slide.33cff765","99x-990x.00a98145","blackjack.d8bee71f","baccarat.0acf59f4","roulette.4b00bdac","flower-poker.b0ba0c21","video-poker.5c517bb7","slots.56aee671","chests.2e38735d","chest-battles.bb23247e","lucky-wheel.9a282025","poker.9655ca00","sports.2ed0288c","duels.3816dbe8"];
ok("22 unique game tiles for 23 games", tileFiles.every(t=>html.includes(t)));
ok("8 sports tiles", ["american-football.1d274994","baseball.f0522237","basketball.b6eb5fa0","boxing-ufc.d75c9752","football.d55e2011","ice-hockey.9c0773b7","table-tennis.5d9ef9f4","tennis.c1e67192"].every(t=>html.includes(t)));
ok("17 currency/payment icons", ["btc.4f29a9c3","eth.263199ca","ltc.f2eeccb6","sol.b0482565","usdt.f94bda31","usdc.913adf09","xrp.71f7e543","trx.691910f7","bch.a3ea9e48","doge.4acb0326","osrs.3ae721eb","rs3.855046e8","visa.ff2cba0e","master-card.865b88dc","apple-pay.1a17d414","google-pay.d1a0a0fc","paypal.6850b06c"].every(t=>html.includes(t)));
ok("footer socials+18+", ["twitter.dfb0a6c4","telegram.af47cb49","discord.ae2d2c21","instagram.678f0999","18-plus.9123aea5"].every(t=>html.includes(t)));
ok("homepage signup CTA exact", html.includes("The #1 Provably Fair RuneScape Gambling Site") && html.includes("Sign In or Register"));
ok("?view=auth opens modal", html.includes('q.get("view")==="auth"') && html.includes('id="authOverlay"'));
ok("auth tabs/labels exact", ["Welcome back","Create your account","It takes less than a minute.","Sign in to pick up where you left off.","Forgot password?","Your password","Confirm password","Same again","New to RuneHall?","Welcome to RuneHall","Provably fair games and a sportsbook, in RuneScape gold and crypto."].every(c=>html.includes(c)));
ok("forgot/reset panels", html.includes('id="panelForgot"') && html.includes('id="panelReset"') && html.includes("Enter your new Password"));
ok("auth handoff runehall ?view=auth", html.includes("https://runehall.com/?view=auth&amp;tab=login"));
ok("reset password inputs disabled", (html.match(/type="password"/g)||[]).length===5);
ok("local hash storage only", html.includes("crypto.subtle.digest") && html.includes("salt:salt,hash:hash") && !html.includes("password:pw"));

// --- Local accounts / Bank / Tip / Rewards ---
ok("validateUsername", L.validateUsername("Brandon_1").ok && !L.validateUsername("x!").ok && !L.validateUsername("").ok);
const tipSt={balance:1000,history:[]}; ok("tip debit", L.tipTransfer(tipSt,250,"alice").ok && tipSt.balance===750);
ok("tip insufficient", !L.tipTransfer(tipSt,9999,"alice").ok && tipSt.balance===750);
ok("tip invalid amount", !L.tipTransfer(tipSt,0,"alice").ok);
const rwSt={balance:100,history:[],claims:{}}; ok("reward claim credits", L.rewardClaim(rwSt,"rakeback",50).ok && rwSt.balance===150);
ok("reward claim once", !L.rewardClaim(rwSt,"rakeback",50).ok && rwSt.balance===150);
ok("top order Bank Rewards Tip Chat", html.indexOf('id="bankTop"')<html.indexOf('id="rewardsTop"') && html.indexOf('id="rewardsTop"')<html.indexOf('id="tipTop"') && html.indexOf('id="tipTop"')<html.indexOf('💬 Chat'));
ok("bank tabs labels", ["Deposit","Withdraw","Transactions","Vault","Gift Cards","Promo Code"].every(x=>html.includes('"'+x+'"')));
ok("tip modal labels", ["Send this tip?","Tips can't be undone once sent.","Tip history","Recipient username"].every(x=>html.includes(x)));
ok("rewards labels", ["Rakeback","LossBack","Free Spins","Raffles","VIP"].every(x=>html.includes(x)));
ok("register/login local handlers", html.includes("registerLocal") && html.includes("loginLocal") && html.includes("The username has already been taken.") && html.includes("These credentials do not match our records."));
ok("session persistence", html.includes("rh_local_session_v1") && html.includes("rh_local_accounts_v1"));
ok("chat uses local username", html.includes("LOCAL_USER||"));
ok("one small local note", (html.match(/Local account ·/g)||[]).length===1);

ok("admin sections hidden in player view", ["adminbalances","simcashier","ads","status","vectors","api","explorer"].every(id=>html.includes('id="'+id+'" class="adminonly"')) && html.includes(".adminonly{display:none!important}"));
ok("admin view hostname/query/hash", html.includes('location.hostname.indexOf("admin.")===0') && html.includes('get("view")==="admin"') && html.includes('location.hash==="#admin"'));
ok("player nav filters admin tools", html.includes("if(IS_ADMIN!==isAdmin)return"));
ok("signin CTAs open modal not navigate", html.includes("document.querySelectorAll('a[href^=\"?view=auth\"]')") && html.includes("e.preventDefault();setAuthTab"));

ok("adminAdjust add/subtract/set", L.adminAdjust(100,"add",50).balance===150 && L.adminAdjust(100,"subtract",30).balance===70 && L.adminAdjust(100,"set",5).balance===5);
ok("adminAdjust refuses negative result", !L.adminAdjust(100,"subtract",101).ok);
ok("admin balance controls adminonly", html.includes('id="adminbalances" class="adminonly"') && html.includes("Admin — Balances") && html.includes("Search username"));
console.log("\nALL " + pass + " TESTS PASSED");
