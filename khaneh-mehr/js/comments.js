/* بخش نظرها و امتیاز زیر هر مقاله */
(function () {
  const { el, date } = UI;
  const stars = (n, cls = "stars") => el("span", { class: cls, "aria-label": n + " از ۵" }, "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n)));
  const fa = n => n.toLocaleString("fa-IR");

  function render(articleId, host) {
    let rating = 0;
    const draw = () => {
      const me = Auth.current(), list = Comments.list(articleId), st = Comments.stats(articleId);
      const head = el("div", { class: "c-head" },
        el("h3", {}, "نظرها (" + fa(st.count) + ")"),
        st.rated ? el("span", { class: "c-avg" }, stars(st.avg), " ", fa(+st.avg.toFixed(1)), " از ۵ (", fa(st.rated), " امتیاز)") : null);

      let form;
      if (me) {
        const ta = el("textarea", { maxlength: "1000", rows: "4", placeholder: "تجربه یا نظرتان درباره این مقاله…", "aria-label": "متن نظر" });
        const msg = el("p", { class: "form-msg", role: "alert" });
        const starBtns = [1, 2, 3, 4, 5].map(n => el("button", { type: "button", "aria-label": n + " ستاره", onclick: () => { rating = rating === n ? 0 : n; paint(); } }, "★"));
        const paint = () => starBtns.forEach((b, i) => b.classList.toggle("on", i < rating));
        paint();
        form = el("form", { class: "c-form", onsubmit: e => {
          e.preventDefault();
          const r = Comments.add(articleId, ta.value, rating);
          if (!r.ok) { msg.textContent = r.error; return; }
          rating = 0; draw(); AuthUI.toast("نظر شما ثبت شد ✓");
        } },
          el("div", { class: "c-me" }, AuthUI.avatar(me, 34), el("b", {}, me.name)),
          ta,
          el("div", { class: "c-row" }, el("div", { class: "rate" }, el("span", {}, "امتیاز شما (اختیاری): "), starBtns), el("button", { class: "btn small" }, "ثبت نظر")),
          msg);
      } else {
        form = el("div", { class: "c-login" },
          el("p", {}, "برای گذاشتن نظر و امتیاز، وارد حساب خود شوید."),
          el("button", { class: "btn small", onclick: () => AuthUI.open("login") }, "ورود"),
          el("button", { class: "btn small ghost", onclick: () => AuthUI.open("register") }, "ثبت‌نام"));
      }

      const items = list.length ? list.map(c => {
        const u = Auth.userById(c.author);
        return el("li", { class: "c-item" },
          AuthUI.avatar(u || { name: c.name, color: "#879477" }, 38),
          el("div", { class: "grow" },
            el("div", { class: "c-meta" }, el("b", {}, (u && u.name) || c.name), c.rating ? stars(c.rating) : null, el("time", {}, date(c.date))),
            el("p", {}, c.text)),
          me && me.id === c.author ? el("button", { class: "c-del", "aria-label": "حذف نظر", onclick: () => {
            if (confirm("این نظر حذف شود؟")) { Comments.remove(c.id); draw(); }
          } }, "حذف") : null);
      }) : [el("li", { class: "c-empty" }, "هنوز نظری ثبت نشده. اولین نفر باشید.")];

      host.replaceChildren(head, form, el("ul", { class: "c-list" }, items),
        el("p", { class: "hint-small" }, "نظرها روی همین مرورگر ذخیره می‌شوند."));
    };
    draw();
    Auth.onChange(draw);
  }
  window.CommentsUI = { render, stars };
})();
