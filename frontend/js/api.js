/**
 * Все запросы к серверу (и внешним API) через fetch.
 */
(function () {
  "use strict";

  const API_BASE =
    window.location.protocol === "file:" ? "http://127.0.0.1:5000" : "";

  async function request(path, options) {
    const opts = options || {};
    const headers = {
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    };
    const res = await fetch(API_BASE + path, {
      credentials: "same-origin",
      ...opts,
      headers,
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = {
        ok: false,
        error: "Сервер вернул не JSON. Запущен ли backend?",
      };
    }
    return { res, data };
  }

  async function getGames(params) {
    const qs = params && params.genre ? "?genre=" + encodeURIComponent(params.genre) : "";
    return request("/api/games" + qs);
  }

  async function getGame(id) {
    return request("/api/games/" + encodeURIComponent(id));
  }

  async function login(payload) {
    return request("/api/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async function register(payload) {
    return request("/api/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async function logout() {
    return request("/api/logout", { method: "POST", body: "{}" });
  }

  async function me() {
    return request("/api/me");
  }

  async function createOrder(payload) {
    return request("/api/orders", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async function getOrders() {
    return request("/api/orders");
  }

  async function getUsers() {
    return request("/api/users");
  }

  async function getDbStatus() {
    return request("/api/db-status");
  }

  async function getWeather(lat, lng) {
    const url =
      "https://api.open-meteo.com/v1/forecast?latitude=" +
      lat +
      "&longitude=" +
      lng +
      "&current=temperature_2m,weather_code&timezone=Europe%2FMoscow";
    const res = await fetch(url);
    if (!res.ok) throw new Error("weather http " + res.status);
    return res.json();
  }

  window.KubikAPI = {
    request,
    getGames,
    getGame,
    login,
    register,
    logout,
    me,
    createOrder,
    getOrders,
    getUsers,
    getDbStatus,
    getWeather,
  };
})();
