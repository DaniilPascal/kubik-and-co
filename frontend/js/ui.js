/**
 * Модальное окно, тосты, фокус, общие UI-хелперы.
 */
(function () {
  "use strict";

  function prefersReducedMotion() {
    return (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function toast(message, type) {
    let box = document.querySelector(".toast-box");
    if (!box) {
      box = document.createElement("div");
      box.className = "toast-box";
      document.body.appendChild(box);
    }
    const el = document.createElement("div");
    el.className = "toast toast--" + (type || "info");
    el.textContent = message;
    box.appendChild(el);
    requestAnimationFrame(() => el.classList.add("is-visible"));
    setTimeout(() => {
      el.classList.remove("is-visible");
      setTimeout(() => el.remove(), 300);
    }, 3200);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  let focusTrapHandler = null;

  function getFocusable(container) {
    return Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), textarea, input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => el.offsetParent !== null || el === document.activeElement);
  }

  function ensureAuthModal() {
    if (document.getElementById("auth-modal")) return;

    const modal = document.createElement("div");
    modal.id = "auth-modal";
    modal.className = "modal";
    modal.setAttribute("aria-hidden", "true");
    modal.innerHTML = `
      <div class="modal__backdrop" data-close-modal></div>
      <div class="modal__dialog" role="dialog" aria-labelledby="auth-title" aria-modal="true">
        <h2 id="auth-title">Вход в аккаунт</h2>
        <div class="auth-tabs">
          <button type="button" class="auth-tab is-active" data-tab="login">Вход</button>
          <button type="button" class="auth-tab" data-tab="register">Регистрация</button>
        </div>

        <form id="form-login" class="auth-form is-active" novalidate>
          <p class="form-db-hint">Данные проверяются в SQLite (таблица users).</p>
          <label>Email или имя
            <input type="text" name="email" required placeholder="you@mail.ru" autocomplete="username">
          </label>
          <label>Пароль
            <input type="password" name="password" required minlength="4" placeholder="••••••••" autocomplete="current-password">
          </label>
          <p class="form-error" hidden></p>
          <button type="submit" class="btn btn-primary btn-block">Войти</button>
        </form>

        <form id="form-register" class="auth-form" novalidate>
          <p class="form-db-hint">Новый пользователь сохраняется в БД SQLite</p>
          <label>Имя
            <input type="text" name="name" required minlength="2" placeholder="Как к вам обращаться" autocomplete="name">
          </label>
          <label>Email
            <input type="email" name="email" required placeholder="you@mail.ru" autocomplete="email">
          </label>
          <label>Пароль
            <input type="password" name="password" required minlength="4" placeholder="минимум 4 символа" autocomplete="new-password">
          </label>
          <label>Повтор пароля
            <input type="password" name="password2" required minlength="4" placeholder="повторите пароль" autocomplete="new-password">
          </label>
          <p class="form-error" hidden></p>
          <button type="submit" class="btn btn-primary btn-block">Создать аккаунт</button>
        </form>
      </div>
    `;
    document.body.appendChild(modal);

    modal.querySelectorAll("[data-close-modal]").forEach((el) => {
      el.addEventListener("click", closeAuthModal);
    });

    modal.querySelectorAll(".auth-tab").forEach((tab) => {
      tab.addEventListener("click", () => switchAuthTab(tab.dataset.tab));
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("is-open")) closeAuthModal();
    });
  }

  function switchAuthTab(name) {
    const modal = document.getElementById("auth-modal");
    if (!modal) return;
    const target = name || "login";
    modal.querySelectorAll(".auth-tab").forEach((t) => {
      t.classList.toggle("is-active", t.dataset.tab === target);
    });
    modal.querySelector("#form-login").classList.toggle("is-active", target === "login");
    modal.querySelector("#form-register").classList.toggle("is-active", target === "register");
    const title = modal.querySelector("#auth-title");
    if (title) {
      title.textContent = target === "register" ? "Регистрация" : "Вход в аккаунт";
    }
    clearFormErrors(modal);
    const focusEl = modal.querySelector(
      target === "register"
        ? "#form-register input[name='name']"
        : "#form-login input[name='email']"
    );
    focusEl?.focus();
  }

  function clearFormErrors(root) {
    root.querySelectorAll(".form-error").forEach((el) => {
      el.hidden = true;
      el.textContent = "";
    });
  }

  function showFormError(form, message) {
    const err = form.querySelector(".form-error");
    if (!err) return;
    err.textContent = message;
    err.hidden = false;
  }

  function enableFocusTrap(modal) {
    disableFocusTrap();
    const dialog = modal.querySelector(".modal__dialog");
    focusTrapHandler = (e) => {
      if (e.key !== "Tab" || !modal.classList.contains("is-open")) return;
      const nodes = getFocusable(dialog);
      if (!nodes.length) {
        e.preventDefault();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", focusTrapHandler);
  }

  function disableFocusTrap() {
    if (focusTrapHandler) {
      document.removeEventListener("keydown", focusTrapHandler);
      focusTrapHandler = null;
    }
  }

  function openAuthModal(tab) {
    ensureAuthModal();
    const modal = document.getElementById("auth-modal");
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    switchAuthTab(tab || "login");
    enableFocusTrap(modal);
  }

  function closeAuthModal() {
    const modal = document.getElementById("auth-modal");
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    disableFocusTrap();
  }

  function initReveal() {
    const items = document.querySelectorAll("[data-reveal]");
    if (!items.length) return;
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-revealed"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    items.forEach((el) => io.observe(el));
  }

  function initCollageMotion() {
    const collage = document.querySelector(".collage");
    if (!collage || prefersReducedMotion()) return;
    collage.addEventListener("mousemove", (e) => {
      const rect = collage.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      collage.querySelectorAll("img").forEach((img, i) => {
        const depth = (i + 1) * 4;
        img.style.translate = x * depth + "px " + y * depth + "px";
      });
    });
    collage.addEventListener("mouseleave", () => {
      collage.querySelectorAll("img").forEach((img) => {
        img.style.translate = "0 0";
      });
    });
  }

  window.KubikUI = {
    toast,
    escapeHtml,
    ensureAuthModal,
    openAuthModal,
    closeAuthModal,
    clearFormErrors,
    showFormError,
    switchAuthTab,
    initReveal,
    initCollageMotion,
    prefersReducedMotion,
  };

  document.addEventListener("DOMContentLoaded", () => {
    if (prefersReducedMotion()) {
      document.documentElement.classList.add("reduced-motion");
    }
    ensureAuthModal();
    initReveal();
    initCollageMotion();
    document.querySelectorAll("[data-open-auth]").forEach((btn) => {
      btn.addEventListener("click", () =>
        openAuthModal(btn.dataset.openAuth || "login")
      );
    });
  });
})();
