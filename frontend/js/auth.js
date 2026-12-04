/**
 * Вход, регистрация, шапка, страница БД.
 */
(function () {
  "use strict";

  const STORAGE_SESSION = "kubik_session";

  function getSession() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_SESSION) || "null");
    } catch {
      return null;
    }
  }

  function setSession(user) {
    if (user) {
      localStorage.setItem(
        STORAGE_SESSION,
        JSON.stringify({
          id: user.id,
          email: user.email,
          name: user.name,
          is_admin: user.is_admin ? 1 : 0,
        })
      );
    } else {
      localStorage.removeItem(STORAGE_SESSION);
    }
    updateAuthUI();
    window.dispatchEvent(new CustomEvent("kubik:session", { detail: user || null }));
  }

  function isAdmin() {
    const s = getSession();
    return !!(s && (s.is_admin === 1 || s.is_admin === true));
  }

  function updateDbNav() {
    document.querySelectorAll(".nav-db").forEach((el) => {
      el.hidden = !isAdmin();
    });
  }

  function updateAuthUI() {
    const slot = document.getElementById("auth-slot");
    if (!slot) return;
    const session = getSession();
    if (session) {
      slot.innerHTML =
        '<span class="user-chip" title="' +
        window.KubikUI.escapeHtml(session.email) +
        '">👤 ' +
        window.KubikUI.escapeHtml(session.name) +
        '</span><button type="button" class="btn-auth btn-auth--out" id="btn-logout">Выйти</button>';
      document.getElementById("btn-logout")?.addEventListener("click", async () => {
        try {
          await window.KubikAPI.logout();
        } catch {
          /* ignore */
        }
        setSession(null);
        window.KubikUI.toast("Вы вышли из аккаунта", "info");
        if (location.pathname.endsWith("db.html")) location.reload();
      });
    } else {
      slot.innerHTML =
        '<button type="button" class="btn-auth" id="btn-open-auth">Войти</button>';
      document.getElementById("btn-open-auth")?.addEventListener("click", () =>
        window.KubikUI.openAuthModal("login")
      );
    }
    updateDbNav();
  }

  async function onLogin(e) {
    e.preventDefault();
    const form = e.target;
    const email = form.email.value.trim().toLowerCase();
    const password = form.password.value;
    window.KubikUI.clearFormErrors(form);

    if (!email || !password) {
      window.KubikUI.showFormError(form, "Заполните email и пароль");
      return;
    }

    const btn = form.querySelector('[type="submit"]');
    btn.disabled = true;
    try {
      const { res, data } = await window.KubikAPI.login({ email, password });
      if (!res.ok || !data.ok) {
        window.KubikUI.showFormError(form, data.error || "Ошибка входа");
        form.classList.add("shake");
        setTimeout(() => form.classList.remove("shake"), 400);
        return;
      }
      setSession(data.user);
      window.KubikUI.closeAuthModal();
      window.KubikUI.toast("Вход: " + data.user.name, "success");
      if (location.pathname.endsWith("db.html")) location.reload();
    } catch (err) {
      window.KubikUI.showFormError(form, "Нет связи с сервером. Запустите backend.");
      console.error(err);
    } finally {
      btn.disabled = false;
    }
  }

  async function onRegister(e) {
    e.preventDefault();
    const form = e.target;
    const name = form.name.value.trim();
    const email = form.email.value.trim().toLowerCase();
    const password = form.password.value;
    const password2 = form.password2.value;
    window.KubikUI.clearFormErrors(form);

    if (name.length < 2) {
      window.KubikUI.showFormError(form, "Укажите имя (минимум 2 символа)");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      window.KubikUI.showFormError(form, "Введите корректный email");
      return;
    }
    if (password.length < 4) {
      window.KubikUI.showFormError(form, "Пароль короче 4 символов");
      return;
    }
    if (password !== password2) {
      window.KubikUI.showFormError(form, "Пароли не совпадают");
      return;
    }

    const btn = form.querySelector('[type="submit"]');
    btn.disabled = true;
    try {
      const { res, data } = await window.KubikAPI.register({ name, email, password });
      if (!res.ok || !data.ok) {
        window.KubikUI.showFormError(form, data.error || "Ошибка регистрации");
        return;
      }
      setSession(data.user);
      window.KubikUI.closeAuthModal();
      window.KubikUI.toast("Аккаунт создан: " + name, "success");
    } catch (err) {
      window.KubikUI.showFormError(form, "Нет связи с сервером. Запустите backend.");
      console.error(err);
    } finally {
      btn.disabled = false;
    }
  }

  function tableHTML(headers, rows) {
    if (!rows.length) return '<p class="db-empty">Пока пусто</p>';
    let html = "<table class='db-table'><thead><tr>";
    headers.forEach((h) => {
      html += "<th>" + h + "</th>";
    });
    html += "</tr></thead><tbody>";
    rows.forEach((row) => {
      html += "<tr>";
      headers.forEach((h) => {
        const v = row[h] == null ? "" : String(row[h]);
        html += "<td>" + v.replace(/</g, "&lt;") + "</td>";
      });
      html += "</tr>";
    });
    html += "</tbody></table>";
    return html;
  }

  async function loadDbPage() {
    const locked = document.getElementById("db-locked");
    const content = document.getElementById("db-content");
    const status = document.getElementById("db-status");
    if (!locked || !content || !status) return;

    if (!isAdmin()) {
      locked.hidden = false;
      content.hidden = true;
      status.textContent = "Раздел доступен только администратору сайта.";
      return;
    }

    locked.hidden = true;
    content.hidden = false;

    try {
      const st = await window.KubikAPI.getDbStatus();
      if (!st.res.ok || !st.data.ok) {
        locked.hidden = false;
        content.hidden = true;
        status.textContent = st.data.error || "Нет доступа к БД";
        return;
      }
      status.textContent =
        "СУБД: " +
        st.data.db +
        " · таблицы: " +
        st.data.tables.join(", ") +
        " · пользователей: " +
        st.data.users +
        " · заказов: " +
        st.data.orders;

      const users = await window.KubikAPI.getUsers();
      document.getElementById("users-table").innerHTML = tableHTML(
        ["id", "name", "email", "is_admin", "created_at"],
        users.data.users || []
      );

      const orders = await window.KubikAPI.getOrders();
      document.getElementById("orders-table").innerHTML = tableHTML(
        [
          "id",
          "user_id",
          "user_email",
          "product",
          "qty",
          "total",
          "customer",
          "phone",
          "delivery",
          "created_at",
        ],
        orders.data.orders || []
      );
    } catch (e) {
      status.textContent = "Сервер не запущен. В терминале: cd backend && python3 wsgi.py";
    }
  }

  window.KubikAuth = {
    getSession,
    setSession,
    isAdmin,
    updateAuthUI,
    loadDbPage,
  };

  document.addEventListener("DOMContentLoaded", async () => {
    window.KubikUI.ensureAuthModal();
    const loginForm = document.getElementById("form-login");
    const registerForm = document.getElementById("form-register");
    loginForm?.addEventListener("submit", onLogin);
    registerForm?.addEventListener("submit", onRegister);

    try {
      const { res, data } = await window.KubikAPI.me();
      if (res.ok && data.ok && data.user) {
        setSession(data.user);
      } else {
        updateAuthUI();
      }
    } catch {
      updateAuthUI();
    }

    loadDbPage();
    window.addEventListener("kubik:session", () => loadDbPage());
  });
})();
