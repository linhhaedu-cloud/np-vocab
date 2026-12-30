/* NP Vocabulary tracker: tên học sinh, lưu kết quả từng bài, nộp bài viết, nhận xét. Không thu thập gì khác. */
(function () {
  var C = window.NPV || {}, LS = window.localStorage;
  var title = (document.title || "").replace(/\s*Vocabulary Exercises\s*$/i, "");
  var unitId = (location.pathname.split("/").pop() || "").replace(/\.html$/i, "").replace(/_Vocabulary_Exercises$/i, "") || title;
  function today() { return new Date().toISOString().slice(0, 10); }
  function getName() { return (LS.getItem("npv_name") || "").trim(); }
  // ---- gửi dữ liệu (có hàng đợi khi mất mạng)
  function queue() { try { return JSON.parse(LS.getItem("npv_q") || "[]"); } catch (e) { return []; } }
  function saveQ(q) { LS.setItem("npv_q", JSON.stringify(q.slice(-200))); }
  function flush() {
    if (!C.endpoint) return; var q = queue(); if (!q.length) return; saveQ([]);
    q.forEach(function (p) {
      fetch(C.endpoint, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(p) })
        .catch(function () { saveQ(queue().concat([p])); });
    });
  }
  function send(type, data) {
    var p = Object.assign({ k: C.key, type: type, name: getName(), unit: unitId, ts: new Date().toISOString() }, data || {});
    saveQ(queue().concat([p])); flush();
  }
  window.addEventListener("online", flush);
  // ---- hỏi tên
  function askName(cb) {
    var o = document.createElement("div");
    o.style.cssText = "position:fixed;inset:0;background:rgba(10,15,30,.78);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px";
    o.innerHTML = '<div style="background:#fff;color:#0d1424;max-width:380px;width:100%;border-radius:14px;padding:22px;font:16px/1.5 system-ui,Arial,sans-serif">' +
      '<h2 style="margin:0 0 6px;font-size:1.2rem">Nhập tên của em / Your name</h2>' +
      '<p style="margin:0 0 12px;color:#434b63;font-size:.92rem">Một chữ hoặc họ tên đều được. Hãy luôn dùng đúng một tên để cô theo dõi tiến độ và chuyên cần của em.</p>' +
      '<input id="npvn" maxlength="60" style="width:100%;padding:10px;font-size:1rem;border:2px solid #9aa3bf;border-radius:8px" placeholder="Ví dụ: Lan hoặc Nguyễn Thị Lan" autocomplete="off">' +
      '<button id="npvb" style="margin-top:12px;width:100%;padding:11px;font-size:1rem;border:0;border-radius:8px;background:#0e7490;color:#fff;cursor:pointer">Bắt đầu / Start</button></div>';
    document.body.appendChild(o);
    var inp = o.querySelector("#npvn"); inp.value = getName(); inp.focus();
    function go() { var v = inp.value.replace(/\s+/g, " ").trim(); if (v.length < 1) { inp.style.borderColor = "#a3261a"; return; } LS.setItem("npv_name", v); o.remove(); cb(); }
    o.querySelector("#npvb").onclick = go; inp.onkeydown = function (e) { if (e.key === "Enter") go(); };
  }
  function badge() {
    var b = document.getElementById("npvbadge");
    if (!b) { b = document.createElement("div"); b.id = "npvbadge"; b.style.cssText = "position:fixed;right:8px;top:8px;z-index:9999;background:#0e7490;color:#fff;padding:4px 10px;border-radius:14px;font:13px system-ui;cursor:pointer;opacity:.92"; b.title = "Bấm để đổi tên"; b.onclick = function () { askName(badge); }; document.body.appendChild(b); }
    b.textContent = "👤 " + getName();
  }
  // ---- móc vào bài tập
  function EE() { try { return typeof E !== 'undefined' ? E : null; } catch (x) { return null; } }
  var t0 = Date.now();
  function hook() {
    if (typeof window.check === "function" && !window.check.__npv) {
      var oc = window.check;
      window.check = function (n, rows) {
        var r = oc.apply(this, arguments);
        try {
          var sc = (document.getElementById("sc") || {}).textContent || "", m = sc.match(/(\d+)\s*\/\s*(\d+)/);
          var ex = (EE() && EE()[n] && EE()[n].t) || String(n);
          if (m) send("score", { ex: ex, score: +m[1], total: +m[2], secs: Math.round((Date.now() - t0) / 1000) });
        } catch (e) {}
        return r;
      };
      window.check.__npv = 1;
    }
    if (typeof window.show === "function" && !window.show.__npv) {
      var os = window.show;
      window.show = function (n) {
        t0 = Date.now(); var r = os.apply(this, arguments);
        try { writingUI(n); } catch (e) {}
        return r;
      };
      window.show.__npv = 1;
      if (EE()) try { writingUI(0); } catch (e) {}
    }
  }
  // ---- bài viết: nút nộp + xem nhận xét
  function writingUI(n) {
    var e = EE() && EE()[n]; var box = document.getElementById("ex");
    if (!e || e.k !== "wr" || !box || box.querySelector(".npvw")) return;
    var d = document.createElement("div"); d.className = "npvw"; d.style.cssText = "margin:14px 0;padding:12px;border:2px dashed #0e7490;border-radius:10px";
    d.innerHTML = '<button class="npvs" style="padding:10px 16px;border:0;border-radius:8px;background:#0e7490;color:#fff;font-size:1rem;cursor:pointer">Nộp bài viết</button> ' +
      '<button class="npvf" style="padding:10px 16px;border:2px solid #0e7490;border-radius:8px;background:transparent;color:inherit;font-size:1rem;cursor:pointer">Xem nhận xét của cô</button>' +
      '<div class="npvm" style="margin-top:10px;white-space:pre-wrap"></div>';
    box.appendChild(d);
    var msg = d.querySelector(".npvm");
    d.querySelector(".npvs").onclick = function () {
      var items = [], filled = 0;
      box.querySelectorAll(".q").forEach(function (q) {
        var vals = [].map.call(q.querySelectorAll("textarea,input[type=text]"), function (i) { return i.value.trim(); });
        if (!vals.length) return; if (vals.join("")) filled++;
        items.push({ prompt: (q.innerText || "").replace(/\s+/g, " ").slice(0, 600), answer: vals.join(" || ").slice(0, 3000) });
      });
      if (!filled) { msg.textContent = "Em chưa viết gì. Hãy viết rồi bấm nộp."; return; }
      send("writing", { ex: e.t, items: items });
      msg.textContent = "✓ Đã nộp. Cô sẽ chấm và đăng nhận xét sau hạn nộp bài.";
    };
    d.querySelector(".npvf").onclick = function () {
      if (!C.endpoint) { msg.textContent = "Chưa kết nối."; return; }
      msg.textContent = "Đang tải…";
      fetch(C.endpoint + "?action=feedback&name=" + encodeURIComponent(getName()) + "&unit=" + encodeURIComponent(unitId) + "&ex=" + encodeURIComponent(e.t))
        .then(function (r) { return r.json(); }).then(function (j) { msg.textContent = j.feedback ? j.feedback : "Cô chưa đăng nhận xét cho bài này."; })
        .catch(function () { msg.textContent = "Không tải được, thử lại sau."; });
    };
  }
  function start() {
    var go = function () { badge(); hook(); if (LS.getItem("npv_open") !== unitId + today()) { LS.setItem("npv_open", unitId + today()); send("open"); } flush(); };
    if (!getName()) askName(go); else go();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(start, 0); }); else setTimeout(start, 0);
})();
