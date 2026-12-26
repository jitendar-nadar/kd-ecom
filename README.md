# KAVÉRA beauty shop

Branded beauty products and cosmetics shop for KAVÉRA in Valliyur. Admin adds products with stock and shades. Customers add listed items to a bag, then send name, phone, and a pickup or delivery note on WhatsApp or by call.

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`.env.local` should include the Atlas `MONGODB_URI` for the `kavera` database.

## Admin

1. Open [http://localhost:3000/admin](http://localhost:3000/admin).
2. Sign in with the password in `.env.local` (`ADMIN_PASSWORD`).
3. Add a product with brand, name, category, size, price, stock quantity, shades with per-shade stock, and photograph.
4. Keep **Show this product in the customer shop** checked to list it for sale.
5. Open **Orders** to review saved WhatsApp orders, confirm them, and mark returns.

Change `ADMIN_PASSWORD` and `SESSION_SECRET` in `.env.local` before sharing the site.

## Contact

Call and WhatsApp use `+91 98941 90755`. Update those numbers in `src/lib/shop.ts` if they change.

## Data

Products, orders, and photographs are stored in MongoDB.

Set `MONGODB_URI` in `.env.local`:

```bash
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER.mongodb.net/kavera?retryWrites=true&w=majority
```

`MONGO_URI` is also accepted. On the first run, the shop copies the current catalog from `data/products.json`, saved orders from `data/orders.json`, and photographs from `public/uploads` into MongoDB if those collections are empty.

## Vercel and MongoDB Atlas

Vercel cannot keep JSON files or uploaded photographs. Use MongoDB Atlas for the live shop, admin, and mobile app.

1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and copy the connection string.
3. In Atlas Network Access, allow `0.0.0.0/0` so Vercel can connect.
4. Put the database name in the URI, for example `...mongodb.net/kavera?retryWrites=true&w=majority`.
5. In Vercel, add `MONGODB_URI`, `ADMIN_PASSWORD`, and `SESSION_SECRET`.
6. To copy the current photographs into Atlas, run the shop once on your computer with the Atlas URI in `.env.local`. After that, Vercel, the website, admin, and the app all use the same live data.

The mobile app should set `EXPO_PUBLIC_SHOP_URL` to the live shop URL, currently `https://kd-ecom.vercel.app`.

## Customer app API

The mobile app reads listed products from these public endpoints:

- `GET /api/shop`
- `GET /api/products`
- `GET /api/products/:id`
- `GET /api/images/:id`
- `POST /api/bag/check`
- `POST /api/orders`
- `GET /api/orders?number=&phone=`
- `POST /api/orders/cancel`

Listed products include `stock`, `inStock`, `shades`, and `shadeStock`. `POST /api/bag/check` rechecks a bag against the live catalog for hidden products, sold-out shades, missing shades, and changed prices. `POST /api/orders` saves a pending order and returns an order number. Stock is reduced when admin confirms the order. `GET /api/orders` looks up status with the order number and mobile number. `POST /api/orders/cancel` cancels a pending order. Checkout is closed outside shop hours. The shop bag page, `/orders`, and the mobile app use these endpoints. Pickup hours, delivery area, and the delivery fee are set in `src/lib/shop.ts`. Privacy details are at `/privacy`.

Only products marked **Show this product in the customer shop** are returned.
