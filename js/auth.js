/* حساب کاربری، ذخیره مقاله و نظرها
   توجه: همه چیز در مرورگر (localStorage) نگه‌داری می‌شود و ورود عمداً ساده است.
   برای ذخیره مشترک بین همه بازدیدکنندگان، این فایل را باید به بک‌اند (مثلاً Django) وصل کرد. */
(function () {
  const K = { users: "mehrUsers", session: "mehrSession", comments: "mehrComments" };
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const listeners = [];
  const emit = () => listeners.forEach(f => { try { f(); } catch (e) {} });
  window.addEventListener("storage", emit); // همگام‌سازی بین تب‌ها

  const norm = e => String(e || "").trim().toLowerCase();
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const COLORS = ["#53664F", "#879477", "#8a6f4d", "#6b7f8e", "#9a6b6b", "#7a6a8f"];
  const err = error => ({ ok: false, error });

  async function hash(email, pass) {
    const text = "mehr|" + email + "|" + pass;
    try {
      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
      }
    } catch (e) {}
    let h = 5381;
    for (const c of text) h = ((h << 5) + h + c.codePointAt(0)) | 0;
    return "f" + (h >>> 0).toString(16);
  }

  const users = () => read(K.users, []);
  const saveUsers = u => write(K.users, u);

  const Auth = {
    onChange(f) { listeners.push(f); },
    current() {
      const id = read(K.session, null);
      return id ? users().find(u => u.id === id) || null : null;
    },
    async register({ name, email, password }) {
      name = String(name || "").trim(); email = norm(email); password = String(password || "");
      if (name.length < 2) return err("نام را وارد کنید (حداقل ۲ حرف).");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err("ایمیل معتبر نیست.");
      if (password.length < 4) return err("رمز عبور حداقل ۴ نویسه باشد.");
      const all = users();
      if (all.some(u => u.email === email)) return err("با این ایمیل قبلاً ثبت‌نام شده است. وارد شوید.");
      const user = {
        id: uid("u"), name, email, hash: await hash(email, password), bio: "", avatar: null,
        color: COLORS[all.length % COLORS.length], saved: [], created: new Date().toISOString()
      };
      all.push(user);
      if (!saveUsers(all)) return err("ذخیره‌سازی مرورگر در دسترس نیست.");
      write(K.session, user.id); emit();
      return { ok: true, user };
    },
    async login({ email, password }) {
      email = norm(email);
      const user = users().find(u => u.email === email);
      if (!user || user.hash !== await hash(email, String(password || ""))) return err("ایمیل یا رمز عبور درست نیست.");
      write(K.session, user.id); emit();
      return { ok: true, user };
    },
    logout() { try { localStorage.removeItem(K.session); } catch (e) {} emit(); },
    update(patch) {
      const me = Auth.current(); if (!me) return false;
      const all = users(), i = all.findIndex(u => u.id === me.id);
      all[i] = { ...all[i], ...patch };
      const ok = saveUsers(all); if (ok) emit();
      return ok;
    },
    async changePassword(oldPass, newPass) {
      const me = Auth.current(); if (!me) return err("ابتدا وارد شوید.");
      if (me.hash !== await hash(me.email, String(oldPass || ""))) return err("رمز فعلی درست نیست.");
      if (String(newPass || "").length < 4) return err("رمز جدید حداقل ۴ نویسه باشد.");
      return Auth.update({ hash: await hash(me.email, newPass) }) ? { ok: true } : err("ذخیره نشد.");
    },
    remove() {
      const me = Auth.current(); if (!me) return;
      saveUsers(users().filter(u => u.id !== me.id));
      write(K.comments, Comments.all().filter(c => c.author !== me.id));
      Auth.logout();
    },
    userById: id => users().find(u => u.id === id) || null,
    usersCount: () => users().length,
    isSaved(articleId) { const me = Auth.current(); return !!me && me.saved.includes(articleId); },
    /* برای کاربر وارد نشده {ok:false} برمی‌گرداند */
    toggleSave(articleId) {
      const me = Auth.current(); if (!me) return { ok: false };
      const saved = me.saved.includes(articleId) ? me.saved.filter(x => x !== articleId) : [articleId, ...me.saved];
      Auth.update({ saved });
      return { ok: true, saved: saved.includes(articleId) };
    }
  };

  const Comments = {
    all: () => read(K.comments, []),
    list(articleId) { return Comments.all().filter(c => c.article === articleId).sort((a, b) => b.date.localeCompare(a.date)); },
    byUser(userId) { return Comments.all().filter(c => c.author === userId).sort((a, b) => b.date.localeCompare(a.date)); },
    stats(articleId) {
      const rated = Comments.list(articleId).filter(c => c.rating > 0);
      return { count: Comments.list(articleId).length, avg: rated.length ? rated.reduce((s, c) => s + c.rating, 0) / rated.length : 0, rated: rated.length };
    },
    add(articleId, text, rating) {
      const me = Auth.current(); if (!me) return err("برای ثبت نظر وارد شوید.");
      text = String(text || "").trim();
      if (text.length < 2) return err("نظر خیلی کوتاه است.");
      if (text.length > 1000) return err("نظر حداکثر ۱۰۰۰ حرف باشد.");
      const all = Comments.all();
      all.push({ id: uid("c"), article: articleId, author: me.id, name: me.name, text, rating: Math.min(5, Math.max(0, +rating || 0)), date: new Date().toISOString() });
      if (!write(K.comments, all)) return err("ذخیره نشد.");
      emit();
      return { ok: true };
    },
    remove(id) {
      const me = Auth.current(); if (!me) return false;
      const all = Comments.all(), c = all.find(x => x.id === id);
      if (!c || c.author !== me.id) return false;
      write(K.comments, all.filter(x => x.id !== id)); emit();
      return true;
    },
    /* برای پنل مدیریت */
    removeAny(id) { write(K.comments, Comments.all().filter(x => x.id !== id)); emit(); }
  };

  window.Auth = Auth;
  window.Comments = Comments;
})();
