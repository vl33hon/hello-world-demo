const searchForm = document.querySelector("#product-search");
const searchInput = document.querySelector("#product-query");
const categorySelect = document.querySelector("#product-category");
const resultsStatus = document.querySelector("#results-status");
const productResults = document.querySelector("#product-results");
const pagination = document.querySelector("#pagination");
const previousPageButton = document.querySelector("#previous-page");
const nextPageButton = document.querySelector("#next-page");
const pageNumber = document.querySelector("#page-number");

let activeRequest;

function createProductCard(product) {
  const item = document.createElement("li");
  item.className = "product-card";

  if (product.category) {
    const category = document.createElement("p");
    category.className = "product-category";
    category.textContent = product.category;
    item.append(category);
  }

  const name = document.createElement("h2");
  name.textContent = product.name;
  item.append(name);

  if (product.description) {
    const description = document.createElement("p");
    description.className = "product-description";
    description.textContent = product.description;
    item.append(description);
  }

  const price = document.createElement("p");
  price.className = "product-price";
  price.textContent = `${product.currency} ${(product.priceCents / 100).toFixed(2)}`;
  item.append(price);

  return item;
}

async function loadProducts(page) {
  if (activeRequest) {
    activeRequest.abort();
  }

  const controller = new AbortController();
  activeRequest = controller;
  const query = searchInput.value.trim();
  const parameters = new URLSearchParams({ page: String(page) });
  if (categorySelect.value) {
    parameters.set("category", categorySelect.value);
  }
  if (query) {
    parameters.set("q", query);
  }

  resultsStatus.textContent = "Loading products...";
  productResults.replaceChildren();
  pagination.hidden = true;

  try {
    const response = await fetch(`/api/products?${parameters}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Product search failed (${response.status}).`);
    }

    const data = await response.json();
    if (!Array.isArray(data.products) || typeof data.hasMore !== "boolean") {
      throw new Error("The product service returned an unexpected response.");
    }

    for (const product of data.products) {
      productResults.append(createProductCard(product));
    }

    if (data.products.length === 0) {
      resultsStatus.textContent = query
        ? "No products found. Try a different search."
        : "No products are available yet.";
    } else {
      resultsStatus.textContent = `Showing ${data.products.length} product${data.products.length === 1 ? "" : "s"}.`;
    }

    previousPageButton.disabled = page <= 1;
    nextPageButton.disabled = !data.hasMore;
    pageNumber.textContent = `Page ${page}`;
    pagination.hidden = page <= 1 && !data.hasMore;
  } catch (error) {
    if (error.name === "AbortError") {
      return;
    }

    console.error(error);
    resultsStatus.textContent = "Products could not be loaded. Please try again.";
  } finally {
    if (activeRequest === controller) {
      activeRequest = undefined;
    }
  }
}

async function loadCategories() {
  const response = await fetch("/api/categories", {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Category list failed (${response.status}).`);
  }

  const data = await response.json();
  if (!Array.isArray(data.categories)) {
    throw new Error("The category service returned an unexpected response.");
  }

  for (const category of data.categories) {
    const option = document.createElement("option");
    option.value = String(category.id);
    option.textContent = category.name;
    categorySelect.append(option);
  }
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  loadProducts(1);
});

previousPageButton.addEventListener("click", () => {
  const currentPage = Number(pageNumber.textContent.replace("Page ", ""));
  if (currentPage > 1) {
    loadProducts(currentPage - 1);
  }
});

nextPageButton.addEventListener("click", () => {
  const currentPage = Number(pageNumber.textContent.replace("Page ", ""));
  loadProducts(currentPage + 1);
});

const initialParameters = new URLSearchParams(window.location.search);
searchInput.value = initialParameters.get("q") || "";
loadCategories()
  .then(() => {
    categorySelect.value = initialParameters.get("category") || "";
    return loadProducts(Number(initialParameters.get("page")) || 1);
  })
  .catch((error) => {
    console.error(error);
    resultsStatus.textContent = "The catalog could not be loaded. Please try again later.";
  });
