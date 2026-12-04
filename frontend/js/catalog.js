/**
 * Список игр, фильтры, синхронизация с адресной строкой.
 */
(function () {
  "use strict";

  function cardHTML(g, withBuy) {
    const esc = window.KubikUI.escapeHtml;
    return (
      '<a class="game-card game-card--link" href="product.html?id=' +
      encodeURIComponent(g.id) +
      '" data-reveal>' +
      '<img src="' +
      esc(g.image) +
      '" alt="' +
      esc(g.short) +
      '">' +
      '<div class="game-card-body">' +
      "<h3>" +
      esc(g.short) +
      "</h3>" +
      '<p class="game-meta">' +
      esc(g.players) +
      " игроков · " +
      esc(g.time) +
      " · " +
      esc(g.age) +
      "</p>" +
      '<p class="price">' +
      Number(g.price).toLocaleString("ru-RU") +
      " ₽</p>" +
      (withBuy ? '<span class="btn btn-primary btn-sm">Купить</span>' : "") +
      "</div></a>"
    );
  }

  function parseMaxPlayers(playersStr) {
    const nums = String(playersStr || "")
      .match(/\d+/g)
      ?.map(Number);
    if (!nums || !nums.length) return null;
    return Math.max.apply(null, nums);
  }

  function readFiltersFromURL() {
    const p = new URLSearchParams(window.location.search);
    return {
      q: (p.get("q") || "").trim(),
      genre: (p.get("genre") || "").trim(),
      players: (p.get("players") || "").trim(),
      price: (p.get("price") || "").trim(),
    };
  }

  function writeFiltersToURL(filters) {
    const url = new URL(window.location.href);
    ["q", "genre", "players", "price"].forEach((key) => {
      const val = (filters[key] || "").trim();
      if (val) url.searchParams.set(key, val);
      else url.searchParams.delete(key);
    });
    history.replaceState(null, "", url.pathname + url.search + url.hash);
  }

  function uniqueGenres(games) {
    const set = new Set();
    games.forEach((g) => {
      if (g.genre) set.add(g.genre);
    });
    return Array.from(set).sort();
  }

  function applyFilters(games, filters) {
    const q = (filters.q || "").toLowerCase();
    const genre = filters.genre || "";
    const playersMax = filters.players ? Number(filters.players) : NaN;
    const priceMax = filters.price ? Number(filters.price) : NaN;

    return games.filter((g) => {
      if (q) {
        const hay = (g.title + " " + g.short).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (genre && g.genre !== genre) return false;
      if (!Number.isNaN(playersMax) && playersMax > 0) {
        const maxP = parseMaxPlayers(g.players);
        if (maxP == null || maxP > playersMax) return false;
      }
      if (!Number.isNaN(priceMax) && priceMax > 0) {
        if (Number(g.price) > priceMax) return false;
      }
      return true;
    });
  }

  function ensureFilterForm(genres, filters) {
    let bar = document.getElementById("catalog-filters");
    const grid = document.getElementById("catalog-grid");
    if (!grid) return null;
    if (!bar) {
      bar = document.createElement("form");
      bar.id = "catalog-filters";
      bar.className = "catalog-filters";
      bar.setAttribute("role", "search");
      grid.parentNode.insertBefore(bar, grid);
    }

    const esc = window.KubikUI.escapeHtml;
    bar.innerHTML =
      '<label class="filter-field">Поиск' +
      '<input type="search" name="q" placeholder="Название" value="' +
      esc(filters.q) +
      '"></label>' +
      '<label class="filter-field">Жанр' +
      '<select name="genre">' +
      '<option value="">Все жанры</option>' +
      genres
        .map(
          (g) =>
            '<option value="' +
            esc(g) +
            '"' +
            (filters.genre === g ? " selected" : "") +
            ">" +
            esc(g) +
            "</option>"
        )
        .join("") +
      "</select></label>" +
      '<label class="filter-field">Не больше игроков' +
      '<input type="number" name="players" min="1" max="20" placeholder="N" value="' +
      esc(filters.players) +
      '"></label>' +
      '<label class="filter-field">Цена до' +
      '<input type="number" name="price" min="0" step="10" placeholder="₽" value="' +
      esc(filters.price) +
      '"></label>' +
      '<button type="submit" class="btn btn-primary filter-submit">Найти</button>' +
      '<button type="button" class="btn btn-ghost filter-reset" data-reset>Сбросить</button>';

    return bar;
  }

  function ensureEmptyBlock() {
    let empty = document.getElementById("catalog-empty");
    const grid = document.getElementById("catalog-grid");
    if (!grid) return null;
    if (!empty) {
      empty = document.createElement("div");
      empty.id = "catalog-empty";
      empty.className = "catalog-empty";
      empty.hidden = true;
      empty.textContent = "Ничего не найдено";
      grid.parentNode.insertBefore(empty, grid);
    }
    return empty;
  }

  function paintCatalog(allGames, genres, filters) {
    const grid = document.getElementById("catalog-grid");
    const empty = ensureEmptyBlock();
    const list = applyFilters(allGames, filters);
    writeFiltersToURL(filters);

    if (!list.length) {
      if (empty) empty.hidden = false;
      grid.innerHTML = "";
      grid.classList.add("catalog-grid--empty");
    } else {
      if (empty) empty.hidden = true;
      grid.classList.remove("catalog-grid--empty");
      grid.innerHTML = list.map((g) => cardHTML(g, true)).join("");
      window.KubikUI.initReveal();
    }
  }

  async function renderHomeCatalog() {
    const grid = document.getElementById("home-catalog");
    const countEl = document.getElementById("games-count");
    if (!grid && !countEl) return;

    const { res, data } = await window.KubikAPI.getGames();
    if (!res.ok || !data.ok) {
      if (grid) grid.innerHTML = "<p>Не удалось загрузить каталог</p>";
      return;
    }
    const games = data.games || [];
    if (countEl) countEl.textContent = String(games.length);
    if (grid) {
      grid.innerHTML = games.slice(0, 3).map((g) => cardHTML(g, false)).join("");
      window.KubikUI.initReveal();
    }
  }

  async function renderCatalogPage() {
    const grid = document.getElementById("catalog-grid");
    if (!grid) return;

    const { res, data } = await window.KubikAPI.getGames();
    if (!res.ok || !data.ok) {
      grid.innerHTML = "<p>Не удалось загрузить каталог</p>";
      return;
    }

    const allGames = data.games || [];
    const genres = uniqueGenres(allGames);
    let filters = readFiltersFromURL();

    const bar = ensureFilterForm(genres, filters);
    ensureEmptyBlock();
    paintCatalog(allGames, genres, filters);

    if (bar && !bar.dataset.bound) {
      bar.dataset.bound = "1";
      bar.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(bar);
        filters = {
          q: String(fd.get("q") || "").trim(),
          genre: String(fd.get("genre") || "").trim(),
          players: String(fd.get("players") || "").trim(),
          price: String(fd.get("price") || "").trim(),
        };
        paintCatalog(allGames, genres, filters);
      });
      bar.addEventListener("click", (e) => {
        if (!e.target.closest("[data-reset]")) return;
        filters = { q: "", genre: "", players: "", price: "" };
        bar.querySelector('[name="q"]').value = "";
        bar.querySelector('[name="genre"]').value = "";
        bar.querySelector('[name="players"]').value = "";
        bar.querySelector('[name="price"]').value = "";
        paintCatalog(allGames, genres, filters);
      });
      // живой поиск без потери URL при вводе
      bar.addEventListener("input", () => {
        const fd = new FormData(bar);
        filters = {
          q: String(fd.get("q") || "").trim(),
          genre: String(fd.get("genre") || "").trim(),
          players: String(fd.get("players") || "").trim(),
          price: String(fd.get("price") || "").trim(),
        };
        paintCatalog(allGames, genres, filters);
      });
      bar.addEventListener("change", () => {
        const fd = new FormData(bar);
        filters = {
          q: String(fd.get("q") || "").trim(),
          genre: String(fd.get("genre") || "").trim(),
          players: String(fd.get("players") || "").trim(),
          price: String(fd.get("price") || "").trim(),
        };
        paintCatalog(allGames, genres, filters);
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderHomeCatalog();
    renderCatalogPage();
  });
})();
