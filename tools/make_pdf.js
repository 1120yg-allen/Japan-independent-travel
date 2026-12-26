// 從 index.html 的 TRIP 資料產生 itinerary.pdf。每次改完 index.html 都要重跑：node tools/make_pdf.js
// 需要 playwright 和 Noto Sans CJK TC 字型。
const {chromium} = require("playwright"), path = require("path");
const root = path.join(__dirname, "..");
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({viewport:{width:390, height:800}});
    await p.goto("file://" + path.join(root, "index.html"), {waitUntil:"domcontentloaded"});
    const T = await p.evaluate("JSON.parse(JSON.stringify(TRIP))");
    const h = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
    const br = s => h(s).replace(/\n/g, "<br>");
    const site = "https://1120yg-allen.github.io/Japan-independent-travel/";
    const wd = d => { const x = new Date(d + "T00:00:00Z"); return `${x.getUTCMonth()+1}/${x.getUTCDate()}（${"日一二三四五六"[x.getUTCDay()]}）`; };
    const table = rows => `<table>${rows.map(([t,a,n,tag]) => `<tr class="${tag==="注意"?"warn":""}"><td class="tm">${h(t)}</td><td><b>${h(a)}</b>${tag?` <i>${h(tag)}</i>`:""}${n?`<p>${br(n)}</p>`:""}</td></tr>`).join("")}</table>`;
    const trans = t => !t || !((t.transport||[]).length || t.plan) ? "" : `<h3>${h(t.title)}</h3>` + (t.transport||[]).map(c => `<div class="card"><b>${h(c.name)}</b>${c.tag?` <i>${h(c.tag)}</i>`:""}${c.time?` <span>${h(c.time)}</span>`:""}${c.how?`<p>${br(c.how)}</p>`:""}${(c.times||[]).map(([k,v])=>`<p><b>${h(k)}</b><br>${br(v)}</p>`).join("")}${c.warn?`<p class="w">注意：${br(c.warn)}</p>`:""}</div>`).join("") + (t.plan ? `<h4>建議時間安排</h4>${table(t.plan)}` : "");
    const day = (d,i) => `<section class="day"><h2><small>Day ${i+1}・${wd(d.date)}</small>${h(d.title)}</h2><p class="route">${h(d.route)}</p>${
      d.flight ? `<div class="card"><b>${h(d.flight.no)}</b>　${h(d.flight.from)} ${h(d.flight.dep)} → ${h(d.flight.to)} ${h(d.flight.arr)}</div>` : ""}${table(d.items)}${
      d.hotel ? `<div class="card"><b>住宿：${h(d.hotel.name)}</b>${d.hotel.tel?`<p>電話 ${h(d.hotel.tel)}</p>`:""}${d.hotel.note?`<p>${br(d.hotel.note)}</p>`:""}</div>` : ""}${trans(d.transit)}${trans(d.free)}</section>`;
    const list = a => `<ul>${a.map(x=>`<li>${h(x)}</li>`).join("")}</ul>`;
    const k = T.ski, bk = T.booking;
    const html = `<!DOCTYPE html><html lang="zh-Hant"><meta charset="utf-8"><title>${h(T.title)}</title><style>
      body{font:10.5pt/1.55 "Noto Sans CJK TC",sans-serif;color:#16263d;margin:0}
      h1{font-size:22pt;margin:0;color:#23406b} h2{font-size:15pt;margin:0;color:#23406b;border-bottom:2px solid #23406b;padding-bottom:3px} h2 small{display:block;font-size:9.5pt;color:#5b6b80;font-weight:400}
      h3{font-size:12pt;margin:14px 0 6px;color:#23406b} h4{font-size:10.5pt;margin:8px 0 2px} h2,h3,h4{break-after:avoid}
      p{margin:2px 0} .route,.meta{color:#5b6b80;font-size:9.5pt} .day,.tools{break-before:page}
      table{border-collapse:collapse;width:100%;margin:6px 0} td{vertical-align:top;padding:5px 6px;border-bottom:1px solid #dbe3ee;overflow-wrap:anywhere} tr,li,.card p{break-inside:avoid}
      td.tm{width:78px;font-weight:700;color:#2f6fb3} td p{color:#44546a;font-size:9.5pt} tr.warn td{background:#fbf1de}
      i{font-style:normal;font-size:8.5pt;background:#e3edf8;border-radius:4px;padding:0 5px} .card{border:1px solid #dbe3ee;border-radius:8px;padding:7px 10px;margin:6px 0;font-size:9.5pt} .card>b{font-size:10.5pt} .w{color:#8a5a12}
      ul{margin:4px 0;padding-left:1.3em} .toc td{padding:4px 6px} .cols{columns:2;column-gap:20px} .cols>div{break-inside:avoid} .chk{list-style:none;padding-left:0}.chk li::before{content:"□ "}
    </style><h1>${h(T.title)}</h1><p class="meta">${wd(T.start)} – ${wd(T.days[T.days.length-1].date)}・${T.days.length} 天・版本：${h(T.version)}</p>
    <div class="card">最新內容、每天天氣預報、餐廳清單請看網頁：<a href="${site}">${site}</a><br>行程有改時，PDF 不會自己更新，請重新匯出。</div>
    <h3>行程總覽</h3><table class="toc">${T.days.map((d,i)=>`<tr><td class="tm">${wd(d.date)}</td><td><b>Day ${i+1}　${h(d.title)}</b><p>${h(d.route)}</p></td></tr>`).join("")}</table>
    ${T.days.map(day).join("")}
    <section class="tools"><h2>旅途工具</h2>
    <h3>${h(bk.title)}</h3><p><b>${h(bk.status)}</b></p>${table(bk.steps.filter(s=>/取票/.test(s[0]+s[1])).map(s=>["",s[0],s[1]]))}<p>備案：${h(bk.fallback)}</p>
    <h3>${h(k.title)}</h3><div class="card"><b>${h(k.rental.name)}</b><p>${h(k.rental.note)}</p></div><table><tr><td><b>姓名</b></td><td><b>板型</b></td><td><b>雪鞋 (cm)</b></td><td><b>租借</b></td></tr>${k.gear.map(r=>`<tr>${r.map(c=>`<td>${h(c)}</td>`).join("")}</tr>`).join("")}</table><p>${h(k.gearNote)}</p><p>${h(k.lesson)}</p><h4>請再確認</h4>${list(k.checks)}
    <h3>行李清單</h3><div class="cols">${T.packing.map(g=>`<div><h4>${h(g.g)}</h4>${list(g.items).replace("<ul>",'<ul class="chk">')}</div>`).join("")}</div>
    <h3>緊急聯絡</h3><table>${T.contacts.map(([a,c])=>`<tr><td><b>${h(a)}</b></td><td>${/待填/.test(c)?"（請自己手寫，不要放在公開網頁）":h(c)}</td></tr>`).join("")}</table></section></html>`;
    if (/>undefined<|\[object Object\]/.test(html)) throw new Error("PDF 內容有缺漏");
    await p.setContent(html); await p.evaluate(() => document.fonts.ready);
    await p.pdf({path: path.join(root, "itinerary.pdf"), format:"A4", printBackground:true, margin:{top:"14mm",bottom:"15mm",left:"13mm",right:"13mm"},
      displayHeaderFooter:true, headerTemplate:"<span></span>", footerTemplate:`<div style="font:8px 'Noto Sans CJK TC';width:100%;text-align:center;color:#5b6b80">${h(T.title)}・${h(T.version)}・<span class="pageNumber"></span> / <span class="totalPages"></span></div>`});
    console.log("ok", T.version);
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
