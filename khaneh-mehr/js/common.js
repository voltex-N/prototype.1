/* سربرگ و پابرگ مشترک */
(function () {
  const { el } = UI;
  const data = Store.load();
  const logo = () => el("a", { class: "logo", href: "index.html" },
    el("span", { class: "mark", "aria-hidden": "true" }, "♡"),
    el("span", {}, el("b", {}, "مهر خانواده"), el("small", {}, "مرجع تخصصی رابطه مادر و دختر")));
  const nav = el("nav", { id: "nav" },
    [["خانه", "index.html"], ["موضوعات", "index.html#topics"], ["مقالات", "index.html#articles"], ["درباره ما", "index.html#about"]]
      .map(([t, h]) => el("a", { href: h, onclick: () => nav.classList.remove("open") }, t)));
  document.getElementById("header").append(el("div", { class: "wrap bar" },
    logo(), nav,
    el("a", { class: "btn small read", href: "index.html#articles" }, "مطالعه مقالات"),
    AuthUI.accountNode(),
    el("button", { class: "burger", "aria-label": "منو", onclick: () => nav.classList.toggle("open") }, "☰")));
  document.getElementById("footer").append(el("div", { class: "wrap foot" },
    el("div", {}, logo(), el("p", {}, data.settings.about)),
    el("div", {}, el("h4", {}, "موضوعات"), data.topics.map(t => el("a", { href: "index.html#" + t.id }, t.title))),
    el("div", {}, el("h4", {}, "ارتباط"), el("a", { href: "mailto:" + data.settings.email }, data.settings.email),
      el("a", { href: "profile.html" }, "حساب کاربری"),
      el("a", { href: "admin/index.html" }, "پنل مدیریت"))),
    el("p", { class: "copy" }, "© مهر خانواده"));
})();
