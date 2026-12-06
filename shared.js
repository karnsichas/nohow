/* โค้ดที่ใช้ร่วมกันระหว่าง index.html (ลูกค้า) และ admin.html (พนักงาน) */
(function () {
  "use strict";
  var C = window.NH_CONFIG || {};
  var TH_D = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
  var TH_M = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  var CUT = 20; /* ปล่อยโต๊ะ 20:00 น. (เวลาไทย) ต้องตรงกับ schema.sql */
  var NS = "http://www.w3.org/2000/svg";

  /* [เลขโต๊ะ, x, y, กว้าง, สูง] ตามผังร้าน; โต๊ะ 8 และ 9 เป็นวงกลม */
  var RECTS = [[1,415,228,161,93],[2,415,351,161,93],[3,415,474,161,93],[4,415,598,161,93],[5,415,721,161,93],[6,443,858,105,147],[7,418,1118,110,92],[10,687,228,87,88],[11,669,378,105,147],[12,669,599,105,147],[13,667,820,105,147],[14,842,255,110,93],[15,847,390,105,147],[16,851,597,105,147],[17,851,816,105,147],[18,1020,255,110,93],[19,1032,390,105,147],[20,1033,598,105,147],[21,1034,816,105,147],[22,1182,255,161,93],[23,1210,390,105,147],[24,1210,599,105,147],[25,1217,808,105,147],[26,1226,1091,105,147],[27,1418,224,161,93],[28,1422,358,161,93],[29,1418,492,161,93],[30,1422,626,161,93],[31,1422,760,161,93],[32,1612,1091,105,147]];
  var T = RECTS.map(function (a) { return { id: "" + a[0], x: a[1], y: a[2], w: a[3], h: a[4] }; });
  T.push({ id: "8", round: 1, x: 467, y: 1292, r: 52 }, { id: "9", round: 1, x: 470, y: 1426, r: 52 });
  var FIX = [[822,20,509,133,"เวที"],[1960,209,167,434,"ห้องน้ำ",1],[698,1254,1448,294,"โซน indoor"]];

  function bkkNow() { return new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Bangkok" })); }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parse(k) { var p = k.split("-"); return new Date(+p[0], p[1] - 1, +p[2]); }
  function label(k) { var d = parse(k); return TH_D[d.getDay()] + " " + d.getDate() + " " + TH_M[d.getMonth()]; }
  /* วันที่จองได้: 14 วัน นับจากวันนี้ (เวลาไทย) ถ้าเลย 20:00 แล้วตัดวันนี้ออก */
  function bookableDays() {
    var n = bkkNow(), out = [];
    for (var i = 0; i < 14; i++) {
      if (i === 0 && n.getHours() >= CUT) continue;
      out.push(iso(new Date(n.getFullYear(), n.getMonth(), n.getDate() + i)));
    }
    return out;
  }
  /* เลย 20:00 ของวันนั้นแล้วหรือยัง */
  function expired(k) { var d = parse(k); d.setHours(CUT, 0, 0, 0); return d <= bkkNow(); }

  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function txt(p, x, y, s) { var t = el("text", { x: x, y: y }, p); t.textContent = s; return t; }

  /* o = { busy(id)->bool, selected, onPick(id, busy), pickBusy } */
  function drawMap(svg, o) {
    svg.innerHTML = "";
    var f = el("g", { "class": "fx", "aria-hidden": "true" }, svg);
    FIX.forEach(function (a) {
      el("rect", { x: a[0], y: a[1], width: a[2], height: a[3], rx: 14 }, f);
      var cx = a[0] + a[2] / 2, cy = a[1] + a[3] / 2, t = txt(f, cx, cy + 15, a[4]);
      if (a[5]) t.setAttribute("transform", "rotate(-90 " + cx + " " + cy + ")");
    });
    T.forEach(function (t) {
      var busy = !!o.busy(t.id), on = o.selected === t.id, ok = !busy || o.pickBusy;
      var g = el("g", {
        "class": "tb" + (busy ? " busy" : "") + (busy && o.pickBusy ? " pickable" : "") + (on ? " on" : ""),
        tabindex: ok ? "0" : "-1", role: "button",
        "aria-label": "โต๊ะ " + t.id + " " + (busy ? "มีคนจองแล้ว" : on ? "เลือกอยู่" : "ว่าง"),
        "aria-pressed": on, "aria-disabled": !ok
      }, svg);
      if (t.round) { el("circle", { cx: t.x, cy: t.y, r: t.r }, g); txt(g, t.x, t.y + 23, t.id); }
      else { el("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: 10 }, g); txt(g, t.x + t.w / 2, t.y + t.h / 2 + 23, t.id); }
      if (ok) {
        var go = function () { o.onPick(t.id, busy); };
        g.onclick = go;
        g.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
      }
    });
  }

  function client() {
    if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY || !window.supabase) return null;
    return window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);
  }
  /* ข้อความผิดพลาดจากฟังก์ชันใน DB (errcode P0001) เป็นภาษาไทยอยู่แล้ว แสดงได้เลย */
  function errText(e) {
    if (e && e.code === "P0001" && e.message) return e.message;
    if (window.console) console.error("[nohow]", e);
    return "ระบบขัดข้อง กรุณาลองอีกครั้ง" + (e && (e.code || e.message) ? " (" + (e.code || e.message) + ")" : "");
  }

  window.NH = { config: C, tables: T, bkkNow: bkkNow, iso: iso, label: label, bookableDays: bookableDays, expired: expired, drawMap: drawMap, client: client, errText: errText };
})();
