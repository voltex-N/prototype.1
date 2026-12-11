/* صفحه حساب کاربری: پروفایل، ذخیره‌شده‌ها، نظرهای من، تنظیمات حساب */
(function () {
  const { el, src, date } = UI;
  const data = Store.load();
  const root = document.getElementById("profile");
  const fa = n => n.toLocaleString("fa-IR");
  const TABS = [["profile", "پروفایل"], ["saved", "ذخیره‌شده‌ها"], ["comments", "نظرهای من"], ["account", "حساب و رمز عبور"]];
  let cur = location.hash.slice(1);
  if (!TABS.some(t => t[0] === cur)) cur = "profile";
  const articleOf = id => data.articles.find(a => a.id === id);
  const go = k => { cur = k; history.replaceState(null, "", "#" + k); render(); };

  const field = (label, value, o = {}) => {
    const input = el(o.area ? "textarea" : "input", { type: o.area ? null : o.type || "text", maxlength: o.max, rows: o.area ? "4" : null, autocomplete: o.auto, dir: o.dir });
    input.value = value || "";
    return { node: el("label", {}, label, input), input };
  };
  const msgBox = () => el("p", { class: "form-msg", role: "alert" });

  /* عکس پروفایل: برش مربع و کوچک‌سازی */
  function pickAvatar(file, done) {
    const url = URL.createObjectURL(file), pic = new Image();
    pic.onload = () => {
      const S = 240, k = Math.min(pic.width, pic.height);
      const c = el("canvas", { width: S, height: S });
      c.getContext("2d").drawImage(pic, (pic.width - k) / 2, (pic.height - k) / 2, k, k, 0, 0, S, S);
      URL.revokeObjectURL(url);
      done(c.toDataURL("image/jpeg", 0.85));
    };
    pic.onerror = () => AuthUI.toast("این فایل عکس معتبر نیست.");
    pic.src = url;
  }

  const views = {
    profile(me) {
      const nameF = field("نام", me.name, { max: "40", auto: "name" }), bioF = field("درباره من (حداکثر ۲۰۰ حرف)", me.bio, { area: true, max: "200" });
      let avatarVal = me.avatar;
      const prev = el("div", { class: "av-prev" }, AuthUI.avatar({ ...me, avatar: avatarVal }, 96));
      const file = el("input", { type: "file", accept: "image/*", hidden: true, onchange: () => {
        if (file.files[0]) pickAvatar(file.files[0], v => { avatarVal = v; prev.replaceChildren(AuthUI.avatar({ ...me, avatar: v }, 96)); });
      } });
      const msg = msgBox();
      const comments = Comments.byUser(me.id).length;
      return [
        el("div", { class: "p-stats" },
          el("div", {}, el("b", {}, fa(me.saved.filter(articleOf).length)), "مقاله ذخیره‌شده"),
          el("div", {}, el("b", {}, fa(comments)), "نظر ثبت‌شده"),
          el("div", {}, el("b", {}, date(me.created) || "—"), "تاریخ عضویت")),
        el("form", { class: "box-card", onsubmit: e => {
          e.preventDefault();
          const name = nameF.input.value.trim();
          if (name.length < 2) { msg.textContent = "نام را وارد کنید."; return; }
          msg.textContent = "";
          if (Auth.update({ name, bio: bioF.input.value.trim().slice(0, 200), avatar: avatarVal })) AuthUI.toast("پروفایل ذخیره شد ✓");
          else msg.textContent = "ذخیره نشد؛ حافظه مرورگر پر است (عکس کوچک‌تری انتخاب کنید).";
        } },
          el("div", { class: "av-row" }, prev, el("div", {},
            el("button", { type: "button", class: "btn small ghost", onclick: () => file.click() }, "انتخاب عکس"), file, " ",
            el("button", { type: "button", class: "btn small ghost", onclick: () => { avatarVal = null; prev.replaceChildren(AuthUI.avatar({ ...me, avatar: null }, 96)); } }, "حذف عکس"))),
          nameF.node,
          el("label", {}, "ایمیل", el("input", { value: me.email, disabled: true, dir: "ltr" })),
          bioF.node, msg, el("button", { class: "btn" }, "ذخیره تغییرات"))
      ];
    },
    saved(me) {
      const list = me.saved.map(articleOf).filter(Boolean);
      if (!list.length) return [el("div", { class: "box-card empty" }, el("p", {}, "هنوز مقاله‌ای ذخیره نکرده‌اید."), el("a", { class: "btn small", href: "index.html#articles" }, "دیدن مقاله‌ها"))];
      return [el("div", { class: "grid" }, list.map(a => el("article", { class: "scard" },
        el("a", { href: "article.html?id=" + encodeURIComponent(a.id) }, el("img", { src: src(a.image), alt: "", loading: "lazy" }),
          el("div", {}, el("small", {}, (data.topics.find(t => t.id === a.topic) || {}).title || ""), el("h3", {}, a.title), el("p", {}, a.summary))),
        el("button", { class: "btn small ghost", onclick: () => { Auth.toggleSave(a.id); AuthUI.toast("از ذخیره‌شده‌ها حذف شد"); } }, "حذف از ذخیره‌ها"))))];
    },
    comments(me) {
      const list = Comments.byUser(me.id);
      if (!list.length) return [el("div", { class: "box-card empty" }, el("p", {}, "هنوز نظری ثبت نکرده‌اید."), el("a", { class: "btn small", href: "index.html#articles" }, "رفتن به مقاله‌ها"))];
      return [el("ul", { class: "c-list" }, list.map(c => {
        const a = articleOf(c.article);
        return el("li", { class: "c-item" }, el("div", { class: "grow" },
          el("div", { class: "c-meta" },
            a ? el("a", { href: "article.html?id=" + encodeURIComponent(a.id) + "#comments" }, el("b", {}, a.title)) : el("b", {}, "(مقاله حذف شده)"),
            c.rating ? CommentsUI.stars(c.rating) : null, el("time", {}, date(c.date))),
          el("p", {}, c.text)),
          el("button", { class: "c-del", onclick: () => { if (confirm("این نظر حذف شود؟")) { Comments.remove(c.id); render(); } } }, "حذف"));
      }))];
    },
    account(me) {
      const o = field("رمز فعلی", "", { type: "password", auto: "current-password", dir: "ltr" }), n = field("رمز جدید (حداقل ۴ نویسه)", "", { type: "password", auto: "new-password", dir: "ltr" });
      const msg = msgBox();
      return [
        el("form", { class: "box-card", onsubmit: async e => {
          e.preventDefault();
          const r = await Auth.changePassword(o.input.value, n.input.value);
          if (!r.ok) { msg.textContent = r.error; return; }
          msg.textContent = ""; o.input.value = n.input.value = ""; AuthUI.toast("رمز عبور تغییر کرد ✓");
        } }, el("h3", {}, "تغییر رمز عبور"), o.node, n.node, msg, el("button", { class: "btn" }, "تغییر رمز")),
        el("div", { class: "box-card" },
          el("button", { class: "btn ghost", onclick: () => { Auth.logout(); AuthUI.toast("از حساب خارج شدید."); } }, "خروج از حساب"), " ",
          el("button", { class: "btn danger", onclick: () => {
            if (confirm("حساب، مقاله‌های ذخیره‌شده و نظرهای شما برای همیشه حذف شود؟")) { Auth.remove(); AuthUI.toast("حساب حذف شد."); }
          } }, "حذف حساب"))
      ];
    }
  };

  function render() {
    const me = Auth.current();
    if (!me) {
      root.replaceChildren(el("div", { class: "box-card empty big" },
        el("h1", {}, "حساب کاربری"),
        el("p", {}, "برای دیدن پروفایل، ذخیره‌شده‌ها و نظرها وارد شوید یا ثبت‌نام کنید."),
        el("div", {}, el("button", { class: "btn", onclick: () => AuthUI.open("login") }, "ورود"), " ",
          el("button", { class: "btn ghost", onclick: () => AuthUI.open("register") }, "ثبت‌نام"))));
      return;
    }
    root.replaceChildren(
      el("div", { class: "p-top" }, AuthUI.avatar(me, 64), el("div", {}, el("h1", {}, me.name), el("p", { class: "p-bio" }, me.bio || "به مهر خانواده خوش آمدید 🌿"))),
      el("div", { class: "p-tabs", role: "tablist" }, TABS.map(([k, n]) => el("button", { role: "tab", "aria-selected": String(k === cur), class: k === cur ? "on" : "", onclick: () => go(k) }, n))),
      ...views[cur](me));
  }
  Auth.onChange(render);
  window.addEventListener("hashchange", () => { const k = location.hash.slice(1); if (TABS.some(t => t[0] === k) && k !== cur) { cur = k; render(); } });
  render();
})();
