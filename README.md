# Tiny Web Demo

A tiny static site with a hello page and a product catalog. It uses plain HTML, CSS, and JavaScript. A Cloudflare Worker serves the static files and provides the product search API backed by D1.

## Run it

Open `public/index.html` in a browser to view the hello page. No installation or build step is required.

The product page needs the deployed Worker and D1 binding, so its search works after Cloudflare setup.

## Set up the product catalog on Cloudflare

1. In Cloudflare, create a D1 database for the project.
2. Open that database's SQL console and run the contents of `migrations/0001_create_products.sql`.
3. In the `hello-world-demo` Worker, open **Settings → Bindings**. Add a D1 database binding named `PRODUCTS_DB` and select the database. Save the settings and redeploy the Worker.
4. The migration inserts your 20 product categories with their IDs and descriptions. Add products through the D1 SQL console, associating each with a category ID. For example:

   ```sql
   INSERT INTO products (name, description, category_id, price_cents, currency)
   VALUES
     ('Desk lamp', 'An adjustable lamp for a reading desk.', 4, 3499, 'USD'),
     ('Canvas tote', 'A reusable everyday shopping bag.', 7, 1800, 'USD');
   ```

The product page searches product names and descriptions, lets visitors filter by category, and searches category names and descriptions too. The Worker returns at most 24 active products per request. Archived records remain in D1 but are excluded from browsing and search:

```sql
UPDATE products SET status = 'archived' WHERE id = 1;
```

The catalog has no public write endpoint; add or update records through an authenticated Cloudflare dashboard for now. Product details returned to the page are visible to visitors, but the browser never receives database credentials or the full database in one response.
