const BASE_URL = "https://jsonplaceholder.typicode.com/albums";
const cache = new Map();

export async function fetchAlbumsPage({ page = 1, limit = 8, signal } = {}) {
  const cacheKey = `${page}|${limit}`;

  if (cache.has(cacheKey)) {
    return { ...cache.get(cacheKey), fromCache: true };
  }

  const endpoint = `${BASE_URL}?_limit=${limit}&_page=${page}`;
  const response = await fetch(endpoint, { signal });

  if (!response.ok) {
    throw new Error(`Ошибка сервера: HTTP ${response.status}`);
  }

  const data = await response.json();
  const total = parseInt(response.headers.get("x-total-count") || "0", 10);
  const result = {
    items: data || [],
    total,
  };

  cache.set(cacheKey, result);
  return { ...result, fromCache: false };
}