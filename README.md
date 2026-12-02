# Tiny Web Demo

A tiny static site with a hello page and a product catalog. It uses plain HTML, CSS, and JavaScript. A Cloudflare Worker serves the static files and provides the product search API backed by D1.

## Run it

Open `public/index.html` in a browser to view the hello page. No installation or build step is required.

The product page needs the deployed Worker and D1 binding, so its search works after Cloudflare setup.

## Set up the product catalog on Cloudflare

The default Wrangler configuration is production (`hello-world-demo`). The named `dev` and `uat` environments deploy as separate Workers and must each use a separate D1 database. Create `hello-world-products-dev` and `hello-world-products-uat` in Cloudflare, then replace the corresponding database ID placeholders in `wrangler.jsonc` with the IDs Cloudflare assigns. Keep the existing production database ID in the default configuration.

The home page reads the environment label from the Worker: it shows **DEV** or **UAT** for those environments and stays blank in production.

Deploy from the matching Git branch with Wrangler:

```sh
npx wrangler deploy --env dev
npx wrangler deploy --env uat
npx wrangler deploy
```

Apply the schema migration separately to each environment's database before using its product API:

```sh
npx wrangler d1 migrations apply hello-world-products-dev --remote --env dev
npx wrangler d1 migrations apply hello-world-products-uat --remote --env uat
npx wrangler d1 migrations apply hello-world-products --remote
```

The migration inserts the same 20 product categories into each database. Product records are not copied between environments: add development/test products to the dev and UAT databases, and production products only to production. Add products through the D1 SQL console, associating each with a category ID. For example:

   ```sql
   INSERT INTO products (name, description, category_id, price_cents, currency)
   VALUES
     ('Desk lamp', 'An adjustable lamp for a reading desk.', 4, 3499, 'USD'),
     ('Canvas tote', 'A reusable everyday shopping bag.', 7, 1800, 'USD');
   ```

The product page searches product names and descriptions, lets visitors filter by category, and searches category names and descriptions too. Each Worker searches only the D1 database bound to its environment and returns at most 24 active products per request. Archived records remain in D1 but are excluded from browsing and search:

```sql
UPDATE products SET status = 'archived' WHERE id = 1;
```

The catalog has no public write endpoint; add or update records through an authenticated Cloudflare dashboard for now. Product details returned to the page are visible to visitors, but the browser never receives database credentials or the full database in one response.
