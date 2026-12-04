/**
 * Вход, регистрация, шапка, страница БД.
 * Доступ админа — только серверная сессия; localStorage хранит имя для шапки.
 */
(function () {
  "use strict";

  const STORAGE_PROFILE = "kubik_profile";
  /** Флаг админа только из ответа /api/me (в памяти), не из localStorage */
  let serverIsAdmin = false;

  function getSession() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_PROFILE) || "null");
    } catch {
      return null;
    }
  }

  function setSession(user) {
    if (user) {
      // Только данные для шапки — без прав доступа
      localStorage.setItem(
        STORAGE_PROFILE,
        JSON.stringify({
          id: user.id,
          email: user.email,
          name: user.name,
        })
      );
      serverIsAdmin = !!(user.is_admin === 1 || user.is_admin === true);
    } else {
      localStorage.removeItem(STORAGE_PROFILE);
      // совместимость со старым ключом
      localStorage.removeItem("kubik_session");
      serverIsAdmin = false;
    }
    updateAuthUI();
    window.dispatchEvent(new CustomEvent("kubik:session", { detail: user || null }));
  }

  function isAdmin() {
    return serverIsAdmin;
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
    if (session && session.name) {
      slot.innerHTML =
        '<span class="user-chip" title="' +
        window.KubikUI.escapeHtml(session.email || "") +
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
        html += "<td>" + window.KubikUI.escapeHtml(v) + "</td>";
      });
      html += "</tr>";
    });
    html += "</tbody></table>";
    return html;
  }

  function showDbLocked(status, message) {
    const locked = document.getElementById("db-locked");
    const content = document.getElementById("db-content");
    if (locked) locked.hidden = false;
    if (content) {
      content.hidden = true;
      content.innerHTML = content.innerHTML; // тело таблиц не показываем
    }
    const users = document.getElementById("users-table");
    const orders = document.getElementById("orders-table");
    if (users) users.innerHTML = "";
    if (orders) orders.innerHTML = "";
    if (status) status.textContent = message;
  }

  async function loadDbPage() {
    const locked = document.getElementById("db-locked");
    const content = document.getElementById("db-content");
    const status = document.getElementById("db-status");
    if (!locked || !content || !status) return;

    // Не доверяем localStorage: сначала спрашиваем сервер
    try {
      const st = await window.KubikAPI.getDbStatus();
      if (!st.res.ok || !st.data.ok) {
        serverIsAdmin = false;
        updateDbNav();
        showDbLocked(
          status,
          st.res.status === 401 || st.res.status === 403
            ? "Раздел доступен только администратору сайта."
            : st.data.error || "Нет доступа к БД"
        );
        return;
      }

      serverIsAdmin = true;
      updateDbNav();
      locked.hidden = true;
      content.hidden = false;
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
      if (!users.res.ok || !users.data.ok) {
        showDbLocked(status, users.data.error || "Нет доступа к пользователям");
        return;
      }
      document.getElementById("users-table").innerHTML = tableHTML(
        ["id", "name", "email", "is_admin", "created_at"],
        users.data.users || []
      );

      const orders = await window.KubikAPI.getOrders();
      if (!orders.res.ok || !orders.data.ok) {
        showDbLocked(status, orders.data.error || "Нет доступа к заказам");
        return;
      }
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
      showDbLocked(
        status,
        "Сервер не запущен. В терминале: cd backend && python3 wsgi.py"
      );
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

    // Старый ключ с is_admin больше не даёт прав
    localStorage.removeItem("kubik_session");

    // Показать имя из localStorage сразу, права — только после /api/me
    updateAuthUI();

    try {
      const { res, data } = await window.KubikAPI.me();
      if (res.ok && data.ok && data.user) {
        setSession(data.user);
      } else {
        serverIsAdmin = false;
        // имя в шапке можно оставить из профиля, но без прав
        updateDbNav();
      }
    } catch {
      serverIsAdmin = false;
      updateDbNav();
    }

    loadDbPage();
    window.addEventListener("kubik:session", () => loadDbPage());
  });
})();
