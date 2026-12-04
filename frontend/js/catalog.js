/**
 * Список игр, фильтры, синхронизация с адресной строкой.
 */
(function () {
  "use strict";

  function cardHTML(g, withBuy) {
    return (
      '<a class="game-card game-card--link" href="product.html?id=' +
      encodeURIComponent(g.id) +
      '" data-reveal>' +
      '<img src="' +
      g.image +
      '" alt="' +
      window.KubikUI.escapeHtml(g.short) +
      '">' +
      '<div class="game-card-body">' +
      "<h3>" +
      window.KubikUI.escapeHtml(g.short) +
      "</h3>" +
      '<p class="game-meta">' +
      g.players +
      " игроков · " +
      g.time +
      " · " +
      g.age +
      "</p>" +
      '<p class="price">' +
      Number(g.price).toLocaleString("ru-RU") +
      " ₽</p>" +
      (withBuy ? '<span class="btn btn-primary btn-sm">Купить</span>' : "") +
      "</div></a>"
    );
  }

  function getGenreFromURL() {
    return new URLSearchParams(window.location.search).get("genre") || "";
  }

  function setGenreInURL(genre) {
    const url = new URL(window.location.href);
    if (genre) url.searchParams.set("genre", genre);
    else url.searchParams.delete("genre");
    history.replaceState(null, "", url.pathname + url.search + url.hash);
  }

  function uniqueGenres(games) {
    const set = new Set();
    games.forEach((g) => {
      if (g.genre) set.add(g.genre);
    });
    return Array.from(set).sort();
  }

  function ensureFilterUI(genres, active) {
    let bar = document.getElementById("catalog-filters");
    const grid = document.getElementById("catalog-grid");
    if (!grid) return null;
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "catalog-filters";
      bar.className = "catalog-filters";
      grid.parentNode.insertBefore(bar, grid);
    }
    bar.innerHTML =
      '<button type="button" class="filter-chip' +
      (!active ? " is-active" : "") +
      '" data-genre="">Все</button>' +
      genres
        .map(
          (g) =>
            '<button type="button" class="filter-chip' +
            (active === g ? " is-active" : "") +
            '" data-genre="' +
            window.KubikUI.escapeHtml(g) +
            '">' +
            window.KubikUI.escapeHtml(g) +
            "</button>"
        )
        .join("");
    return bar;
  }

  async function renderHomeCatalog() {
    const grid = document.getElementById("home-catalog");
    if (!grid) return;
    const { res, data } = await window.KubikAPI.getGames();
    if (!res.ok || !data.ok) {
      grid.innerHTML = "<p>Не удалось загрузить каталог</p>";
      return;
    }
    grid.innerHTML = (data.games || []).slice(0, 3).map((g) => cardHTML(g, false)).join("");
    window.KubikUI.initReveal();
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
    let active = getGenreFromURL();
    if (active && !genres.includes(active)) active = "";

    const paint = (genre) => {
      setGenreInURL(genre);
      const bar = ensureFilterUI(genres, genre);
      const list = genre
        ? allGames.filter((g) => g.genre === genre)
        : allGames;
      grid.innerHTML = list.map((g) => cardHTML(g, true)).join("");
      if (bar && !bar.dataset.bound) {
        bar.dataset.bound = "1";
        bar.addEventListener("click", (e) => {
          const btn = e.target.closest("[data-genre]");
          if (!btn) return;
          paint(btn.dataset.genre || "");
        });
      }
    };

    paint(active);
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderHomeCatalog();
    renderCatalogPage();
  });
})();
