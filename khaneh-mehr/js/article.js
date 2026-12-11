(function () {
  const { el, src, safeUrl, date } = UI;
  const data = Store.load();
  const a = data.articles.find(x => x.id === new URLSearchParams(location.search).get("id"));
  const box = document.getElementById("article");
  if (!a) { box.append(el("h1", {}, "مقاله پیدا نشد"), el("a", { class: "btn", href: "index.html#articles" }, "بازگشت به مقالات")); return; }
  const t = data.topics.find(x => x.id === a.topic) || { links: [], title: "" };
  document.title = a.title + " | مهر خانواده";
  // متن ساده: خط خالی = بند جدید، خط شروع‌شده با ## = زیرعنوان
  const body = a.body.split("\n").filter(l => l.trim()).map(l => l.startsWith("##") ? el("h2", {}, l.replace(/^##\s*/, "")) : el("p", {}, l));
  const related = data.articles.filter(x => x.topic === a.topic && x.id !== a.id);

  /* دکمه ذخیره مقاله */
  const saveBtn = el("button", { class: "save-btn", type: "button" });
  const paintSave = () => {
    const on = Auth.isSaved(a.id);
    saveBtn.classList.toggle("on", on);
    saveBtn.setAttribute("aria-pressed", String(on));
    saveBtn.textContent = on ? "♥ ذخیره شد" : "♡ ذخیره مقاله";
  };
  const toggle = () => {
    const r = Auth.toggleSave(a.id);
    if (r.ok) AuthUI.toast(r.saved ? "به ذخیره‌شده‌ها اضافه شد ✓" : "از ذخیره‌شده‌ها حذف شد");
  };
  saveBtn.onclick = () => {
    if (!Auth.current()) { AuthUI.toast("برای ذخیره مقاله ابتدا وارد شوید."); AuthUI.open("login", () => { if (!Auth.isSaved(a.id)) toggle(); }); return; }
    toggle();
  };
  Auth.onChange(paintSave); paintSave();

  const comments = el("section", { class: "comments", id: "comments", "aria-label": "نظرها" });
  box.append(
    el("a", { class: "crumb", href: "index.html#" + a.topic }, t.title),
    el("h1", {}, a.title), el("p", { class: "lead" }, a.summary),
    el("div", { class: "meta-row" }, el("time", {}, date(a.date)), saveBtn),
    el("figure", { class: "frame wide" }, el("img", { src: src(a.image), alt: a.title })),
    el("div", { class: "prose" }, body),
    el("div", { class: "more" }, el("h3", {}, "منابع بیشتر"),
      el("ul", { class: "links" }, t.links.map(l => el("li", {}, el("a", { href: safeUrl(l.url), target: "_blank", rel: "noopener noreferrer" }, l.title + " ↗")))),
      related.length ? el("h3", {}, "مقاله‌های مرتبط") : null,
      el("ul", { class: "links" }, related.map(r => el("li", {}, el("a", { href: "article.html?id=" + encodeURIComponent(r.id) }, r.title))))),
    comments);
  CommentsUI.render(a.id, comments);
  if (location.hash === "#comments") comments.scrollIntoView();
})();
