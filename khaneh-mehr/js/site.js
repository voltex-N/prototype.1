(function () {
  const { el, src, safeUrl, date } = UI;
  const data = Store.load();
  const $ = id => document.getElementById(id);

  /* اسلایدر */
  const slides = data.settings.slides;
  let i = 0, timer;
  const nodes = slides.map((s, n) => el("div", { class: "slide" },
    el("div", { class: "slide-text" },
      el(n ? "h2" : "h1", {}, s.title), el("p", {}, s.text),
      el("a", { class: "btn", href: "#topics" }, "مطالعه بیشتر ←")),
    el("div", { class: "slide-img" }, el("img", { src: src(s.image), alt: "" }))));
  const dots = slides.map((_, n) => el("button", { "aria-label": "اسلاید " + (n + 1), onclick: () => show(n) }));
  function show(n) {
    i = n % nodes.length;
    nodes.forEach((s, k) => { s.classList.toggle("on", k === i); s.inert = k !== i; });
    dots.forEach((d, k) => d.classList.toggle("on", k === i));
    clearInterval(timer);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) timer = setInterval(() => show(i + 1), 6000);
  }
  $("hero").append(el("div", { class: "slides" }, nodes), el("div", { class: "dots" }, dots));
  if (nodes.length) show(0);

  /* کارت‌های دسته‌بندی */
  $("cats").append(...data.topics.map(t => el("a", { class: "cat", href: "#" + t.id },
    el("img", { src: src(t.image), alt: "" }), el("b", {}, t.title), el("span", {}, t.short))));

  /* چهار بخش موضوعی */
  const mini = a => el("a", { class: "mini", href: "article.html?id=" + encodeURIComponent(a.id) },
    el("img", { src: src(a.image), alt: "", loading: "lazy" }),
    el("span", {}, el("b", {}, a.title), el("small", {}, a.summary)));
  $("sections").append(...data.topics.map(t => el("section", { class: "topic", id: t.id },
    el("div", { class: "wrap topic-grid" },
      el("figure", { class: "frame" }, el("img", { src: src(t.image), alt: t.title, loading: "lazy" }), el("figcaption", {}, t.short)),
      el("div", {},
        el("h2", {}, t.title), el("p", {}, t.intro),
        el("h3", {}, "مقاله‌ها"),
        data.articles.filter(a => a.topic === t.id).map(mini),
        el("h3", {}, "بیشتر بخوانید در سایت‌های دیگر"),
        el("ul", { class: "links" }, (t.links || []).map(l => el("li", {},
          el("a", { href: safeUrl(l.url), target: "_blank", rel: "noopener noreferrer" }, l.title + " ↗"))))))
  )));

  /* همه مقالات: فیلتر و جستجو */
  let filter = "all";
  const q = $("search");
  function render() {
    const term = q.value.trim();
    const list = data.articles
      .filter(a => (filter === "all" || a.topic === filter) && (a.title + a.summary + a.body).includes(term))
      .sort((a, b) => b.date.localeCompare(a.date));
    $("grid").replaceChildren(...list.map(a => el("a", { class: "card", href: "article.html?id=" + encodeURIComponent(a.id) },
      el("img", { src: src(a.image), alt: "", loading: "lazy" }),
      el("div", {}, el("small", {}, (data.topics.find(t => t.id === a.topic) || {}).title || ""),
        el("h3", {}, a.title), el("p", {}, a.summary), el("time", {}, date(a.date))))));
    $("empty").hidden = list.length > 0;
  }
  const chips = [{ id: "all", title: "همه" }, ...data.topics].map(t => el("button", {
    class: "chip" + (t.id === "all" ? " on" : ""),
    onclick: e => { filter = t.id; chips.forEach(c => c.classList.remove("on")); e.target.classList.add("on"); render(); }
  }, t.title));
  $("chips").append(...chips);
  q.addEventListener("input", render);
  render();

  /* دعوت به عضویت (برای کاربر وارد نشده) */
  const join = el("section", { class: "wrap join" },
    el("h2", {}, "به مهر خانواده بپیوندید"),
    el("ul", {}, ["مقاله‌های دلخواه را ذخیره کنید", "نظر و امتیاز خود را بگذارید", "پروفایل شخصی داشته باشید"].map(x => el("li", {}, "✓ " + x))),
    el("div", {}, el("button", { class: "btn", onclick: () => AuthUI.open("register") }, "ثبت‌نام رایگان"), " ", el("button", { class: "btn ghost", onclick: () => AuthUI.open("login") }, "ورود")));
  const joinSlot = el("div", {});
  document.getElementById("about").before(joinSlot);
  const drawJoin = () => joinSlot.replaceChildren(...(Auth.current() ? [] : [join]));
  Auth.onChange(drawJoin); drawJoin();
  $("aboutText").textContent = data.settings.about;
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
})();
