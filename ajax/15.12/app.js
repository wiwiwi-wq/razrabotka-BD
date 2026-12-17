const API_URL = "https://api.tvmaze.com/search/shows?q=";
const input = document.getElementById("searchInput");
const statusEl = document.getElementById("status");
const resultsEl = document.getElementById("results");

let currentController = null;
let debounceTimer = null;

function setStatus(text, isError = false, onRetry = null) {
  statusEl.textContent = text;
  statusEl.className = isError ? "status error" : "status";

  if (onRetry) {
    const btn = document.createElement("button");
    btn.textContent = "Повторить";
    btn.addEventListener("click", onRetry);
    statusEl.appendChild(btn);
  }
}

function renderShows(shows) {
  resultsEl.replaceChildren();

  if (shows.length === 0) {
    setStatus("Ничего не найдено");
    return;
  }

  setStatus(`Найдено сериалов: ${shows.length}`);
  const fragment = document.createDocumentFragment();

  for (const item of shows) {
    const show = item.show || {};
    const card = document.createElement("div");
    card.className = "card";

    const title = document.createElement("strong");
    title.textContent = show.name || "Без названия";

    const language = show.language ? show.language : "не указан";
    const rating =
      show.rating && typeof show.rating.average === "number"
        ? ` ${show.rating.average}`
        : "нет оценок";

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = `Язык: ${language} | Рейтинг:${rating}`;

    card.append(title, meta);
    fragment.appendChild(card);
  }

  resultsEl.appendChild(fragment);
}

async function fetchShows(query) {
  if (currentController) {
    currentController.abort();
  }

  currentController = new AbortController();
  const timeoutId = setTimeout(() => currentController.abort("timeout"), 5000);

  resultsEl.replaceChildren();
  setStatus("Загрузка...");

  try {
    const url = `${API_URL}${encodeURIComponent(query)}`;
    const response = await fetch(url, { signal: currentController.signal });

    if (!response.ok) {
      throw new Error(`Ошибка сервера: HTTP ${response.status}`);
    }

    const data = await response.json();
    renderShows(Array.isArray(data) ? data : []);
  } catch (err) {
    if (err.name === "AbortError") {
      if (currentController.signal.reason === "timeout") {
        setStatus("Превышено время ожидания (5 сек).", true, () =>
          fetchShows(query),
        );
      }
      return;
    }

    const message = err.message.startsWith("Ошибка сервера")
      ? err.message
      : "Сетевая ошибка. Проверьте подключение.";

    setStatus(message, true, () => fetchShows(query));
  } finally {
    clearTimeout(timeoutId);
  }
}

input.addEventListener("input", (e) => {
  const query = e.target.value.trim();
  clearTimeout(debounceTimer);

  if (!query) {
    if (currentController) currentController.abort();
    resultsEl.replaceChildren();
    setStatus("Введите запрос для поиска");
    return;
  }

  debounceTimer = setTimeout(() => fetchShows(query), 400);
});