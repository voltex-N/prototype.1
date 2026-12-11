/* رابط کاربری حساب: پنجره ورود/ثبت‌نام، منوی کاربر در سربرگ، آواتار و پیام کوتاه */
(function () {
  const { el } = UI;

  function toast(msg) {
    let t = document.getElementById("ptoast");
    if (!t) { t = el("div", { id: "ptoast", role: "status" }); document.body.append(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove("show"), 3200);
  }

  function avatar(user, size = 36) {
    const box = `width:${size}px;height:${size}px`;
    if (user && user.avatar) return el("img", { class: "avatar", src: user.avatar, alt: "", style: box });
    const ch = (String((user && user.name) || "؟").trim()[0]) || "؟";
    return el("span", { class: "avatar", "aria-hidden": "true", style: `${box};background:${user ? user.color : "#879477"};font-size:${Math.round(size * 0.45)}px` }, ch);
  }

  /* ---------- پنجره ورود / ثبت‌نام ---------- */
  let dlg;
  function close() { if (dlg) { dlg.close ? dlg.close() : dlg.remove(); dlg = null; } }

  function open(mode = "login", done) {
    close();
    dlg = el("dialog", { class: "auth", "aria-label": "ورود یا ثبت‌نام" });
    const d = dlg;
    const body = el("div", {});
    const draw = m => {
      mode = m;
      const isReg = m === "register";
      const name = el("input", { type: "text", autocomplete: "name", required: isReg, maxlength: "40" });
      const email = el("input", { type: "email", autocomplete: "email", required: true, dir: "ltr" });
      const pass = el("input", { type: "password", autocomplete: isReg ? "new-password" : "current-password", required: true, minlength: "4", dir: "ltr" });
      const show = el("input", { type: "checkbox", onchange: () => { pass.type = show.checked ? "text" : "password"; } });
      const msg = el("p", { class: "form-msg", role: "alert" });
      const submit = el("button", { class: "btn wide" }, isReg ? "ساخت حساب" : "ورود");
      const form = el("form", { class: "auth-form", novalidate: true, onsubmit: async e => {
        e.preventDefault(); msg.textContent = ""; submit.disabled = true;
        const res = isReg
          ? await Auth.register({ name: name.value, email: email.value, password: pass.value })
          : await Auth.login({ email: email.value, password: pass.value });
        submit.disabled = false;
        if (!res.ok) { msg.textContent = res.error; return; }
        close();
        toast(isReg ? "خوش آمدید! حساب شما ساخته شد ✓" : "خوش آمدید، " + res.user.name);
        if (done) done(res.user);
      } },
        isReg ? el("label", {}, "نام و نام خانوادگی", name) : null,
        el("label", {}, "ایمیل", email),
        el("label", {}, "رمز عبور", pass),
        el("label", { class: "check" }, show, " نمایش رمز"),
        msg, submit);
      body.replaceChildren(
        el("div", { class: "auth-tabs", role: "tablist" },
          el("button", { role: "tab", "aria-selected": String(!isReg), class: isReg ? "" : "on", onclick: () => draw("login") }, "ورود"),
          el("button", { role: "tab", "aria-selected": String(isReg), class: isReg ? "on" : "", onclick: () => draw("register") }, "ثبت‌نام")),
        el("p", { class: "auth-intro" }, isReg
          ? "با ساخت حساب می‌توانید مقاله‌ها را ذخیره کنید، نظر بگذارید و پروفایل داشته باشید."
          : "برای ذخیره مقاله‌ها و ثبت نظر وارد شوید."),
        form,
        el("p", { class: "auth-note" }, "اطلاعات حساب فقط روی همین مرورگر ذخیره می‌شود."));
      setTimeout(() => (isReg ? name : email).focus(), 30);
    };
    d.append(el("button", { class: "auth-x", "aria-label": "بستن", onclick: close }, "✕"), body);
    d.addEventListener("click", e => { if (e.target === d) close(); });
    d.addEventListener("close", () => { d.remove(); if (dlg === d) dlg = null; });
    document.body.append(d);
    draw(mode);
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  }

  /* ---------- منوی کاربر در سربرگ ---------- */
  function accountNode() {
    const box = el("div", { class: "account" });
    const render = () => {
      const me = Auth.current();
      if (!me) {
        box.replaceChildren(
          el("button", { class: "btn small ghost", onclick: () => open("login") }, "ورود"),
          el("button", { class: "btn small", onclick: () => open("register") }, "ثبت‌نام"));
        return;
      }
      const menu = el("div", { class: "menu", hidden: true },
        el("a", { href: "profile.html" }, "پروفایل من"),
        el("a", { href: "profile.html#saved" }, "ذخیره‌شده‌ها (" + me.saved.length + ")"),
        el("a", { href: "profile.html#comments" }, "نظرهای من"),
        el("button", { onclick: () => { Auth.logout(); toast("از حساب خارج شدید."); } }, "خروج"));
      const btn = el("button", { class: "me", "aria-haspopup": "true", "aria-expanded": "false", onclick: e => {
        e.stopPropagation(); const opening = menu.hidden; menu.hidden = !opening; btn.setAttribute("aria-expanded", String(opening));
      } }, avatar(me, 32), el("span", { class: "me-name" }, me.name.split(" ")[0]));
      box.replaceChildren(btn, menu);
    };
    document.addEventListener("click", () => { const m = box.querySelector(".menu"); if (m) m.hidden = true; });
    Auth.onChange(render);
    render();
    return box;
  }

  window.AuthUI = { open, close, toast, avatar, accountNode };
})();
