(function () {
  const { el, src } = UI;
  const $ = id => document.getElementById(id);
  let data = Store.load();
  const PASS = "khanehMehrPass";
  const get = (s, k) => { try { return s.getItem(k); } catch (e) { return null; } };

  let toastTimer;
  const toast = m => { const t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 3500); };
  function save(msg = "ذخیره شد ✓") {
    if (Store.save(data)) { toast(msg); return true; }
    data = Store.load();
    toast("ذخیره نشد: حافظه مرورگر پر است. عکس کوچک‌تری انتخاب کنید.");
    return false;
  }

  /* ورود (محافظت ساده سمت مرورگر) */
  function open() { $("login").hidden = true; $("panel").hidden = false; tab("articles"); }
  $("login").addEventListener("submit", e => {
    e.preventDefault();
    if ($("pass").value === (get(localStorage, PASS) || "1234")) { try { sessionStorage.setItem("km", "1"); } catch (x) {} open(); }
    else $("loginError").textContent = "رمز عبور نادرست است.";
  });
  $("logout").onclick = () => { try { sessionStorage.removeItem("km"); } catch (x) {} location.reload(); };

  /* ابزار فرم */
  const field = (label, value, o = {}) => {
    const input = el(o.area ? "textarea" : "input", { type: o.area ? null : o.type || "text", class: o.long ? "long" : null, required: o.required });
    input.value = value || "";
    return { node: el("label", {}, label, input), input };
  };
  /* عکس: کوچک‌سازی و تبدیل به متن برای ذخیره */
  function imageField(value) {
    const state = { value };
    const img = el("img", { class: "preview", src: src(value, "../"), alt: "پیش‌نمایش" });
    const file = el("input", { type: "file", accept: "image/*", onchange: () => {
      const f = file.files[0]; if (!f) return;
      const url = URL.createObjectURL(f), pic = new Image();
      pic.onload = () => {
        const k = Math.min(1, 1100 / pic.width, 1100 / pic.height);
        const c = el("canvas", { width: Math.round(pic.width * k), height: Math.round(pic.height * k) });
        const x = c.getContext("2d"); x.fillStyle = "#F7F4EE"; x.fillRect(0, 0, c.width, c.height); x.drawImage(pic, 0, 0, c.width, c.height);
        state.value = img.src = c.toDataURL("image/jpeg", 0.8);
        URL.revokeObjectURL(url);
      };
      pic.onerror = () => toast("این فایل عکس معتبر نیست.");
      pic.src = url;
    } });
    state.node = el("label", {}, "عکس (از رایانه انتخاب کنید)", file, img);
    return state;
  }
  const form = (onsubmit, ...kids) => el("form", { class: "box", onsubmit: e => { e.preventDefault(); onsubmit(); } }, ...kids);
  const saveBtn = () => el("button", { class: "btn" }, "ذخیره");

  const views = {
    comments() {
      const all = Comments.all().sort((x, y) => y.date.localeCompare(x.date));
      return [el("h2", {}, "نظرها و کاربران"),
        el("p", { class: "hint" }, "کاربران ثبت‌نام‌شده در این مرورگر: " + Auth.usersCount() + " — نظرها: " + all.length + ". (نظرها و حساب‌ها در مرورگر هر بازدیدکننده ذخیره می‌شوند.)"),
        ...(all.length ? all.map(c => {
          const art = data.articles.find(x => x.id === c.article);
          return el("div", { class: "box row" },
            el("div", { class: "grow" }, el("b", {}, c.name), el("span", { class: "hint" }, " — " + (art ? art.title : "(مقاله حذف شده)") + (c.rating ? " — " + c.rating + " ستاره" : "")), el("div", {}, c.text)),
            el("button", { class: "btn small danger", onclick: () => { if (confirm("این نظر حذف شود؟")) { Comments.removeAny(c.id); tab("comments"); } } }, "حذف"));
        }) : [el("p", {}, "هنوز نظری ثبت نشده است.")])];
    },
    articles() {
      return [el("h2", {}, "مقاله‌ها"),
        el("p", {}, el("button", { class: "btn", onclick: () => edit() }, "+ مقاله جدید")),
        ...data.articles.map(a => el("div", { class: "box row" },
          el("img", { src: src(a.image, "../"), alt: "" }),
          el("div", { class: "grow" }, el("b", {}, a.title), el("div", { class: "hint" }, (data.topics.find(t => t.id === a.topic) || {}).title || "")),
          el("button", { class: "btn small ghost", onclick: () => edit(a) }, "ویرایش"),
          el("button", { class: "btn small danger", onclick: () => {
            if (!confirm("مقاله «" + a.title + "» حذف شود؟")) return;
            data.articles = data.articles.filter(x => x.id !== a.id); save("حذف شد"); tab("articles");
          } }, "حذف")))];
    },
    topics() {
      return [el("h2", {}, "موضوعات و لینک‌ها"), ...data.topics.map(t => {
        const title = field("عنوان", t.title, { required: true }), short = field("زیرعنوان", t.short),
          intro = field("معرفی", t.intro, { area: true }), pic = imageField(t.image),
          links = field("لینک سایت‌های دیگر (هر خط: عنوان | آدرس)", (t.links || []).map(l => l.title + " | " + l.url).join("\n"), { area: true });
        return form(() => {
          const lines = links.input.value.split("\n").filter(l => l.trim()).map(l => {
            const k = l.lastIndexOf("|"); return { title: l.slice(0, k).trim(), url: l.slice(k + 1).trim(), ok: k > 0 };
          });
          if (lines.some(l => !l.ok || !l.title || !/^https?:\/\//i.test(l.url))) return toast("هر خط باید «عنوان | https://…» باشد.");
          Object.assign(t, { title: title.input.value, short: short.input.value, intro: intro.input.value, image: pic.value,
            links: lines.map(({ title, url }) => ({ title, url })) });
          save();
        }, title.node, short.node, intro.node, links.node, pic.node, saveBtn());
      })];
    },
    home() {
      const s = data.settings;
      const about = field("متن درباره ما", s.about, { area: true }), mail = field("ایمیل", s.email, { type: "email" });
      return [el("h2", {}, "صفحه اصلی"), ...s.slides.map((sl, n) => {
        const title = field("عنوان اسلاید " + (n + 1), sl.title, { required: true }), text = field("متن", sl.text, { area: true }), pic = imageField(sl.image);
        return form(() => { Object.assign(sl, { title: title.input.value, text: text.input.value, image: pic.value }); save(); }, title.node, text.node, pic.node, saveBtn());
      }), form(() => { s.about = about.input.value; s.email = mail.input.value; save(); }, about.node, mail.node, saveBtn())];
    },
    backup() {
      const download = (name, text) => {
        const a = el("a", { href: URL.createObjectURL(new Blob([text], { type: "text/plain" })), download: name });
        a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      };
      const imp = el("input", { type: "file", accept: ".json,.js", onchange: async () => {
        try {
          let t = await imp.files[0].text();
          const d = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1));
          if (!Store.valid(d)) throw 0;
          d.version = Math.max(d.version || 1, window.SITE_DATA.version);
          data = d; save("بازیابی شد ✓");
        } catch (e) { toast("فایل پشتیبان معتبر نیست."); }
      } });
      const pass = field("رمز جدید (حداقل ۴ نویسه)", "", { type: "password" });
      return [el("h2", {}, "انتشار و پشتیبان"),
        el("div", { class: "box" }, el("h3", {}, "انتشار تغییرات"),
          el("p", { class: "hint" }, "تغییرات فقط در همین مرورگر ذخیره می‌شود. برای اینکه بازدیدکنندگان هم ببینند، فایل data.js را دریافت و در پوشه js سایت جایگزین کنید."),
          el("button", { class: "btn", onclick: () => {
            data.version = Date.now(); save("فایل آماده شد");
            download("data.js", "window.SITE_DATA = " + JSON.stringify(data, null, 1) + ";\n");
          } }, "دریافت data.js")),
        el("div", { class: "box" }, el("h3", {}, "بازیابی از فایل پشتیبان"), imp),
        form(() => {
          if (pass.input.value.length < 4) return toast("رمز کوتاه است.");
          try { localStorage.setItem(PASS, pass.input.value); pass.input.value = ""; toast("رمز تغییر کرد ✓"); } catch (e) { toast("ذخیره رمز ممکن نشد."); }
        }, pass.node, saveBtn()),
        el("div", { class: "box" }, el("button", { class: "btn danger", onclick: () => {
          if (confirm("همه تغییرات این مرورگر پاک شود؟")) { Store.reset(); data = Store.load(); toast("به محتوای اولیه برگشت"); }
        } }, "بازگشت به محتوای اولیه"))];
    }
  };

  function edit(a) {
    const cur = a || { id: "a" + Date.now(), topic: data.topics[0].id, title: "", summary: "", body: "", image: "images/card-1.jpg", date: new Date().toISOString().slice(0, 10) };
    const title = field("عنوان", cur.title, { required: true }), summary = field("خلاصه", cur.summary, { required: true }),
      body = field("متن مقاله (برای زیرعنوان، خط را با ## شروع کنید)", cur.body, { area: true, long: true, required: true }),
      date = field("تاریخ", cur.date, { type: "date", required: true }), pic = imageField(cur.image);
    const topic = el("select", {}, data.topics.map(t => el("option", { value: t.id }, t.title)));
    topic.value = cur.topic;
    $("view").replaceChildren(el("h2", {}, a ? "ویرایش مقاله" : "مقاله جدید"), form(() => {
      const next = { ...cur, topic: topic.value, title: title.input.value, summary: summary.input.value, body: body.input.value, date: date.input.value, image: pic.value };
      const k = data.articles.findIndex(x => x.id === cur.id);
      if (k < 0) data.articles.unshift(next); else data.articles[k] = next;
      if (save()) tab("articles");
    }, title.node, el("label", {}, "موضوع", topic), summary.node, body.node, date.node, pic.node,
      el("div", { class: "row" }, saveBtn(), el("button", { type: "button", class: "btn ghost", onclick: () => tab("articles") }, "انصراف"))));
    scrollTo(0, 0);
  }

  const names = { articles: "مقاله‌ها", topics: "موضوعات و لینک‌ها", home: "صفحه اصلی", comments: "نظرها و کاربران", backup: "انتشار و پشتیبان" };
  const buttons = Object.entries(names).map(([k, n]) => el("button", { "data-k": k, onclick: () => tab(k) }, n));
  $("tabs").append(...buttons);
  function tab(k) {
    buttons.forEach(b => b.classList.toggle("on", b.dataset.k === k));
    $("view").replaceChildren(...views[k]());
  }
  if (get(sessionStorage, "km")) open();
})();
