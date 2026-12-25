# KAVÉRA beauty shop

Branded beauty products and cosmetics shop for KAVÉRA in Valliyur. Admin adds products. Customers see listed items and enquire on WhatsApp or by call.

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Admin

1. Open [http://localhost:3000/admin](http://localhost:3000/admin).
2. Sign in with the password in `.env.local` (`ADMIN_PASSWORD`).
3. Add a product with brand, name, category, size, price, and photograph.
4. Keep **Show this product in the customer shop** checked to list it for sale.

Change `ADMIN_PASSWORD` and `SESSION_SECRET` in `.env.local` before sharing the site.

## Contact

Call and WhatsApp use `+91 98941 90755`. Update those numbers in `src/lib/shop.ts` if they change.

## Data

Products are stored in `data/products.json`. Photographs are saved in `public/uploads`.
