const PAGE_SIZE = 24;
const MAX_PAGE = 10000;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Cache-Control": status === 200 ? "public, max-age=60" : "no-store",
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function environmentResponse(env) {
  const environment = env.APP_ENV === "dev" || env.APP_ENV === "uat"
    ? env.APP_ENV
    : "";

  return new Response(JSON.stringify({ environment }), {
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function methodNotAllowed() {
  return jsonResponse({ error: "Method not allowed." }, 405);
}

async function listCategories(env) {
  if (!env.PRODUCTS_DB) {
    return jsonResponse({ error: "Product database is not configured." }, 503);
  }

  try {
    const { results } = await env.PRODUCTS_DB
      .prepare("SELECT id, name, description FROM categories ORDER BY id")
      .all();

    return jsonResponse({
      categories: results.map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description,
      })),
    });
  } catch (error) {
    console.error("Category lookup failed.", error);
    return jsonResponse({ error: "Categories are temporarily unavailable." }, 500);
  }
}

async function searchProducts(request, env) {
  if (!env.PRODUCTS_DB) {
    return jsonResponse({ error: "Product database is not configured." }, 503);
  }

  const url = new URL(request.url);
  const query = (url.searchParams.get("q") || "").trim();
  const pageValue = url.searchParams.get("page") || "1";
  const categoryValue = url.searchParams.get("category");

  if (query.length > 100) {
    return jsonResponse({ error: "Search text must be 100 characters or fewer." }, 400);
  }

  if (!/^[1-9]\d*$/.test(pageValue)) {
    return jsonResponse({ error: "Page must be a positive integer." }, 400);
  }

  const page = Number(pageValue);
  if (!Number.isSafeInteger(page) || page > MAX_PAGE) {
    return jsonResponse({ error: "Page is out of range." }, 400);
  }

  if (
    categoryValue !== null
    && (!/^[1-9]\d*$/.test(categoryValue) || !Number.isSafeInteger(Number(categoryValue)))
  ) {
    return jsonResponse({ error: "Category must be a positive integer." }, 400);
  }

  const categoryId = categoryValue === null ? null : Number(categoryValue);
  const pattern = `%${query.replace(/[!%_]/g, "!$&")}%`;

  try {
    const { results } = await env.PRODUCTS_DB
      .prepare(
        `SELECT p.id, p.name, p.description, c.name AS category,
                p.price_cents, p.currency
         FROM products AS p
         JOIN categories AS c ON c.id = p.category_id
         WHERE p.status = 'active'
           AND (? IS NULL OR p.category_id = ?)
           AND (
             p.name LIKE ? ESCAPE '!'
             OR p.description LIKE ? ESCAPE '!'
             OR c.name LIKE ? ESCAPE '!'
             OR c.description LIKE ? ESCAPE '!'
           )
         ORDER BY p.name COLLATE NOCASE, p.id
         LIMIT ? OFFSET ?`,
      )
      .bind(
        categoryId,
        categoryId,
        pattern,
        pattern,
        pattern,
        pattern,
        PAGE_SIZE + 1,
        (page - 1) * PAGE_SIZE,
      )
      .all();

    const hasMore = results.length > PAGE_SIZE;
    const products = results.slice(0, PAGE_SIZE).map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      category: row.category,
      priceCents: row.price_cents,
      currency: row.currency,
    }));

    return jsonResponse({ products, page, hasMore });
  } catch (error) {
    console.error("Product search failed.", error);
    return jsonResponse({ error: "Product search is temporarily unavailable." }, 500);
  }
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    if (pathname === "/api/categories") {
      return request.method === "GET" ? listCategories(env) : methodNotAllowed();
    }

    if (pathname === "/api/environment") {
      return request.method === "GET" ? environmentResponse(env) : methodNotAllowed();
    }

    if (pathname === "/api/products") {
      return request.method === "GET" ? searchProducts(request, env) : methodNotAllowed();
    }

    return env.ASSETS.fetch(request);
  },
};
