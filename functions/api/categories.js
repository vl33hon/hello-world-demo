function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Cache-Control": status === 200 ? "public, max-age=300" : "no-store",
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function onRequestGet({ env }) {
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
