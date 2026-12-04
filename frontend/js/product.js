/**
 * Карточка товара и форма заказа. Цена приходит с GET /api/games/:id.
 */
(function () {
  "use strict";

  let currentGame = null;

  async function loadProduct() {
    if (!document.getElementById("product-title")) return;

    const params = new URLSearchParams(window.location.search);
    const id = params.get("id") || "carcassonne";
    const { res, data } = await window.KubikAPI.getGame(id);

    if (!res.ok || !data.ok || !data.game) {
      document.getElementById("product-title").textContent = "Игра не найдена";
      document.getElementById("product-desc").textContent =
        "Проверьте ссылку или вернитесь в каталог.";
      const form = document.getElementById("form-order");
      if (form) form.hidden = true;
      return;
    }

    const game = data.game;
    currentGame = game;

    document.title = game.title + " — Кубик & Ко";
    document.getElementById("product-breadcrumb").innerHTML =
      '<a href="index.html">Главная</a> · <a href="catalog.html">Каталог</a> · ' +
      window.KubikUI.escapeHtml(game.short);
    document.getElementById("product-image").src = game.image;
    document.getElementById("product-image").alt = game.title;
    document.getElementById("product-title").textContent = game.title;
    document.getElementById("product-desc").textContent = game.desc;
    document.getElementById("product-price").textContent =
      Number(game.price).toLocaleString("ru-RU") + " ₽";

    const badge = document.getElementById("product-badge");
    if (game.badge) {
      badge.hidden = false;
      badge.textContent = game.badge;
    } else {
      badge.hidden = true;
    }

    document.getElementById("product-specs").innerHTML =
      "<div class='spec'><dt>Игроки</dt><dd>" +
      game.players +
      " человек</dd></div>" +
      "<div class='spec'><dt>Время партии</dt><dd>" +
      game.time +
      "</dd></div>" +
      "<div class='spec'><dt>Возраст</dt><dd>от " +
      String(game.age).replace("+", "") +
      " лет</dd></div>" +
      "<div class='spec'><dt>Жанр</dt><dd>" +
      game.genre +
      "</dd></div>" +
      "<div class='spec'><dt>Сложность</dt><dd>" +
      game.difficulty +
      "</dd></div>" +
      "<div class='spec'><dt>Издатель</dt><dd>" +
      game.publisher +
      "</dd></div>";

    document.getElementById("product-box").innerHTML = (game.box || [])
      .map(function (item) {
        return "<li>" + window.KubikUI.escapeHtml(item) + "</li>";
      })
      .join("");

    const form = document.getElementById("form-order");
    form.dataset.gameId = game.id;
    form.dataset.price = String(game.price);
    form.dataset.product = game.title;
    refreshTotal();
  }

  function refreshTotal() {
    const form = document.getElementById("form-order");
    const qtyInput = form?.querySelector('[name="qty"]');
    const totalEl = document.getElementById("order-total");
    if (!form || !qtyInput || !totalEl) return;
    const unitPrice = Number(form.dataset.price || 0);
    const qty = Math.max(1, Number(qtyInput.value) || 1);
    qtyInput.value = qty;
    totalEl.textContent = (unitPrice * qty).toLocaleString("ru-RU") + " ₽";
  }

  function initOrderForm() {
    const form = document.getElementById("form-order");
    if (!form) return;

    const qtyInput = form.querySelector('[name="qty"]');
    qtyInput?.addEventListener("input", refreshTotal);
    form.querySelectorAll("[data-qty]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const delta = Number(btn.dataset.qty);
        qtyInput.value = Math.max(1, (Number(qtyInput.value) || 1) + delta);
        refreshTotal();
      });
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const session = window.KubikAuth.getSession();
      if (!session || !session.id) {
        window.KubikUI.toast("Сначала войдите — заказ пишется в БД", "error");
        window.KubikUI.openAuthModal("login");
        return;
      }

      if (!currentGame) {
        window.KubikUI.toast("Игра не загружена", "error");
        return;
      }

      const name = form.customer.value.trim();
      const phone = form.phone.value.trim();
      const delivery = form.delivery.value;
      const qty = Number(qtyInput.value) || 1;
      const err = form.querySelector(".form-error");

      if (err) {
        err.hidden = true;
        err.textContent = "";
      }

      if (name.length < 2) {
        if (err) {
          err.textContent = "Укажите имя получателя";
          err.hidden = false;
        }
        return;
      }
      if (!/^[\d\s+\-()]{10,}$/.test(phone)) {
        if (err) {
          err.textContent = "Введите корректный телефон";
          err.hidden = false;
        }
        return;
      }

      const payload = {
        game_id: currentGame.id,
        qty,
        customer: name,
        phone,
        delivery,
      };

      const btn = form.querySelector('[type="submit"]');
      btn.disabled = true;
      try {
        const { res, data } = await window.KubikAPI.createOrder(payload);
        if (!res.ok || !data.ok) {
          if (err) {
            err.textContent = data.error || "Ошибка сохранения заказа";
            err.hidden = false;
          }
          return;
        }

        form.reset();
        qtyInput.value = 1;
        refreshTotal();

        const success = document.getElementById("order-success");
        if (success) {
          success.hidden = false;
          success.innerHTML =
            "<strong>Заказ #" +
            data.order.id +
            " записан в таблицу orders</strong><br>Сумма: " +
            Number(data.order.total).toLocaleString("ru-RU") +
            " ₽. Мы свяжемся по телефону " +
            window.KubikUI.escapeHtml(phone) +
            ".";
          success.classList.add("is-visible");
        }
        window.KubikUI.toast("Заказ сохранён (#" + data.order.id + ")", "success");
      } catch (ex) {
        if (err) {
          err.textContent = "Нет связи с сервером";
          err.hidden = false;
        }
        console.error(ex);
      } finally {
        btn.disabled = false;
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initOrderForm();
    loadProduct();
  });
})();
