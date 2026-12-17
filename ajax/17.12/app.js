import { fetchAlbumsPage } from "./api.js";

const LIMIT = 8;
const searchInput = document.getElementById("searchInput");
const statusEl = document.getElementById("status");
const gridEl = document.getElementById("grid");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const pageInfo = document.getElementById("pageInfo");

const state = {
  query: "",
  page: 1,
  totalPages: 1,
  allLoaded: false,
};

let controller = null;
let debounceTimer = null;

function setStatus(text, isError = false, onRetry = null) {
  statusEl.textContent = text;
  statusEl.className = isError ? "status error" : "status";

  if (onRetry) {
    const btn = document.createElement("button");
    btn.textContent = "Повторить";
    btn.style.marginLeft = "8px";
    btn.addEventListener("click", onRetry);
    statusEl.appendChild(btn);
  }
}

function updatePager() {
  pageInfo.textContent = `Страница ${state.page} из ${state.totalPages}`;
  prevBtn.disabled = state.page <= 1;
  nextBtn.disabled = state.page >= state.totalPages;
}

function renderCards(items) {
  gridEl.replaceChildren();
  const fragment = document.createDocumentFragment();

  for (const item of items) {
    const card = document.createElement("div");
    card.className = "card";

    const title = document.createElement("strong");
    title.textContent = item.title;

    const meta = document.createElement("div");
    meta.textContent = `Пользователь #${item.userId} · id ${item.id}`;

    card.append(title, meta);
    fragment.appendChild(card);
  }

  gridEl.appendChild(fragment);
}

function filterByQuery(items) {
  if (!state.query) return items;
  const q = state.query.toLowerCase();
  return items.filter((item) => item.title.toLowerCase().includes(q));
}

async function loadPage() {
  if (controller) controller.abort();
  controller = new AbortController();

  setStatus("Загрузка...");
  prevBtn.disabled = true;
  nextBtn.disabled = true;

  try {
    const { items: all, total, fromCache } = await fetchAlbumsPage({
      page: state.page,
      limit: LIMIT,
      signal: controller.signal,
    });

    state.totalPages = Math.max(1, Math.ceil(total / LIMIT));
    updatePager();

    const items = filterByQuery(all);

    if (items.length === 0) {
      gridEl.replaceChildren();
      if (state.query) {
        setStatus("Ничего не найдено");
        return;
      }
    }

    renderCards(items);
    const sourceLabel = fromCache ? "из кэша" : "с сервера";
    setStatus(`Показано ${items.length} из ${total} (${sourceLabel})`);
  } catch (err) {
    if (err.name === "AbortError") return;
    setStatus(`Ошибка загрузки: ${err.message}`, true, loadPage);
  }
}

prevBtn.addEventListener("click", () => {
  if (state.page > 1) {
    state.page -= 1;
    loadPage();
  }
});

nextBtn.addEventListener("click", () => {
  if (state.page < state.totalPages) {
    state.page += 1;
    loadPage();
  }
});

searchInput.addEventListener("input", (e) => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    state.query = e.target.value.trim();
    state.page = 1;
    loadPage();
  }, 400);
});

loadPage();