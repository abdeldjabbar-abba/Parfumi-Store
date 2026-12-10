# Parfumi Backend

REST API for a perfume-only e-commerce app.

## Stack
- Node.js + Express
- MongoDB Atlas + Mongoose
- JWT authentication
- bcryptjs password hashing
- Cash on Delivery

## Setup

1. Install Node.js (LTS).
2. In this folder run `npm install`.
3. Copy `.env.example` to `.env`.
4. Put your MongoDB Atlas URI and a long random `JWT_SECRET` in `.env`.
5. Set `DELIVERY_FEE` to your delivery fee (in the same currency unit as product prices).
6. Run `npm start`.

Health check: `GET http://localhost:5000/api/health`

## Create the first admin

Add these temporary seed values to `.env`:

```env
ADMIN_NAME=Store Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=use_a_long_unique_password_here
```

Run `npm run seed:admin`, then remove the ADMIN_PASSWORD line from `.env`.
The seed script refuses to overwrite an existing account.

After logging in as admin, additional admins can be created using:
`POST /api/admin/admins` with a valid admin Bearer token.

## Authentication

Send the token in protected requests:

`Authorization: Bearer YOUR_JWT`

Public registration always creates a customer. It never accepts a role from the request.

## API overview

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`

### User profile (authenticated)
- `GET /api/users/me`
- `PATCH /api/users/me`
- `PATCH /api/users/me/password`
- `DELETE /api/users/me` (deactivates account)

### Addresses (authenticated)
- `GET /api/addresses`
- `POST /api/addresses`
- `PATCH /api/addresses/:id`
- `DELETE /api/addresses/:id`

### Brands
- `GET /api/brands`
- `GET /api/brands/:id`
- `POST /api/brands` (admin)
- `PATCH /api/brands/:id` (admin)
- `DELETE /api/brands/:id` (admin; blocked if products reference the brand)

### Products
- `GET /api/products`
- `GET /api/products/:id`
- `POST /api/products` (admin)
- `PATCH /api/products/:id` (admin)
- `DELETE /api/products/:id` (admin; soft-deactivates)

Product listing query examples:
`/api/products?search=sauvage&gender=Men&sort=price_asc&page=1&limit=12`

Supported filters: `search`, `brand`, `gender`, `concentration`, `family`, `minPrice`, `maxPrice`.
`search` is a partial, case-insensitive match over name, SKU, description, fragrance family, notes and brand name.
`GET /api/products/filters` returns the fragrance families and price range that exist in the store.
Supported sort: `newest`, `price_asc`, `price_desc`, `name`.

### Cart (authenticated)
- `GET /api/cart`
- `POST /api/cart/items` body: `{ "product_id": "...", "quantity": 1 }`
- `PATCH /api/cart/items/:itemId` body: `{ "quantity": 2 }`
- `DELETE /api/cart/items/:itemId`
- `DELETE /api/cart`

### Orders (authenticated)
- `POST /api/orders` body: `{ "address_id": "...", "customer_note": "..." }`
- `GET /api/orders`
- `GET /api/orders/:id`
- `PATCH /api/orders/:id/cancel`
- `PATCH /api/orders/:id/confirm-delivery`

### Admin (admin only)
- `GET /api/admin/dashboard`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:id/status` body: `{ "is_active": false }`
- `GET /api/admin/orders`
- `PATCH /api/admin/orders/:id/status` body: `{ "status": "accepted" }`
- `GET /api/admin/users?role=customer&search=` (customers with `orders_count` and `total_spent`)
- `GET /api/admin/users/:id` (customer profile, saved addresses, order history)
- `GET /api/admin/products` (includes hidden products; `status=active|inactive`, same filters as the public list)
- `GET /api/admin/products/:id`
- `GET /api/admin/orders?status=pending` (`status` can be a comma separated list, e.g. `shipped,delivered`)
- `POST /api/admin/admins`

## Order lifecycle

- Customer checkout creates a `pending` order.
- Admin can move `pending` to `accepted` or `rejected`.
- Admin can move `accepted` to `shipped`.
- Customer confirms receipt: `shipped` to `delivered`.
- Customer can cancel only while `pending` or `accepted`.
- Stock is deducted during checkout and restored when a pre-shipping order is cancelled/rejected.
- Payment method is always `cash_on_delivery`; payment status becomes `paid` when customer confirms delivery in this starter implementation.

## Important implementation notes

- MongoDB transactions are used for checkout and cancellation/rejection stock changes. Use an Atlas replica-set cluster (Atlas clusters support transactions); standalone local MongoDB does not support multi-document transactions.
- Product and order item snapshots preserve the product name, SKU, size, concentration and price at purchase time.
- The API stores image URLs only. Uploading images requires a separate storage provider and upload workflow.
- Configure `CLIENT_ORIGIN` for your Expo development environment before production. CORS is currently permissive when it is not configured.
- This is a solid learning-project baseline, not a production security audit. Before public deployment add request rate limiting, email verification/password reset, structured logging, stricter CORS, and automated integration tests.
