/* ذخیره و خواندن داده‌ها: نسخه مدیریت‌شده در مرورگر، وگرنه data.js */
(function () {
  const KEY = "khanehMehrData";
  const clone = o => JSON.parse(JSON.stringify(o));
  // نام قدیمی سایت در داده‌های ذخیره‌شده قبلی هم به نام جدید تبدیل می‌شود
  const rename = d => JSON.parse(JSON.stringify(d).split("خانه مهر").join("مهر خانواده"));
  const valid = d => d && d.settings && Array.isArray(d.settings.slides) && Array.isArray(d.topics) && Array.isArray(d.articles);
  window.Store = {
    valid,
    load() {
      try {
        const d = JSON.parse(localStorage.getItem(KEY));
        // اگر data.js تازه‌تری منتشر شده باشد، همان نمایش داده می‌شود
        if (valid(d) && d.version >= window.SITE_DATA.version) return rename(d);
      } catch (e) {}
      return clone(window.SITE_DATA);
    },
    save(d) {
      try { localStorage.setItem(KEY, JSON.stringify(d)); return true; }
      catch (e) { return false; }
    },
    reset() { try { localStorage.removeItem(KEY); } catch (e) {} }
  };
  window.UI = {
    el(tag, attrs, ...kids) {
      const n = document.createElement(tag);
      for (const [k, v] of Object.entries(attrs || {})) {
        if (v == null || v === false) continue;
        if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
        else if (k === "class") n.className = v;
        else n.setAttribute(k, v === true ? "" : v);
      }
      n.append(...kids.flat().filter(x => x != null && x !== false));
      return n;
    },
    safeUrl: u => /^https?:\/\//i.test(u || "") ? u : "#",
    src(path, base = "") { return /^(data:|https?:)/i.test(path || "") ? path : base + (path || "images/card-1.jpg"); },
    date(s) { const d = new Date(s); return isNaN(d) ? "" : d.toLocaleDateString("fa-IR", { year: "numeric", month: "long", day: "numeric" }); }
  };
})();
