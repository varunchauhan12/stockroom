# Stockroom API

Base URL: `http://localhost:4000/api` (the Vite dev server proxies `http://localhost:5173/api` to it).

All requests and responses use JSON. The schemas are defined once in
[`shared/src/contracts.ts`](../shared/src/contracts.ts) with Zod. The backend validates every request
against them, and the frontend client (`frontend/src/api/client.ts`) uses the inferred TypeScript types.
If you change this document, change the contract file too.

## Conventions

- Successful responses wrap the payload in `data`. List responses also include `meta`.
- Unknown fields in request bodies are rejected with `400 VALIDATION_ERROR`.
- Product `status` is derived by the server and can't be set by clients.
- Timestamps are ISO 8601 strings in UTC.
- Prices are US dollars with at most two decimal places.

## Data model

### Product

| Field          | Type                                             | Notes                                                   |
| -------------- | ------------------------------------------------ | ------------------------------------------------------- |
| `id`           | string                                           | Server-generated, e.g. `prd_3f9c0a1b2c4d`               |
| `sku`          | string                                           | Unique, case-insensitive; stored upper case. `^[A-Z0-9][A-Z0-9-]{2,31}$` |
| `name`         | string                                           | 1–120 characters                                        |
| `category`     | string                                           | 1–60 characters                                         |
| `price`        | number                                           | 0–1,000,000, at most two decimals                       |
| `quantity`     | integer                                          | Units on hand, 0–1,000,000                              |
| `reorderLevel` | integer                                          | Low-stock threshold, 0–1,000,000                        |
| `supplier`     | string                                           | 0–80 characters, defaults to `""`                       |
| `status`       | `"in_stock"` \| `"low_stock"` \| `"out_of_stock"` | Derived, see below                                      |
| `createdAt`    | string                                           | ISO 8601                                                |
| `updatedAt`    | string                                           | ISO 8601, changes on every update                       |

### Stock status rules

| Condition                         | Status         |
| --------------------------------- | -------------- |
| `quantity == 0`                   | `out_of_stock` |
| `0 < quantity <= reorderLevel`    | `low_stock`    |
| `quantity > reorderLevel`         | `in_stock`     |

A `reorderLevel` of `0` turns off low-stock alerts for that product.

### Errors

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [{ "field": "price", "message": "Price cannot be negative" }]
  }
}
```

| HTTP | `code`             | When                                                         |
| ---- | ------------------ | ------------------------------------------------------------ |
| 400  | `VALIDATION_ERROR` | Invalid body or query, malformed JSON, stock would go below 0 |
| 404  | `NOT_FOUND`        | Unknown product id or route                                  |
| 409  | `CONFLICT`         | SKU already used by another product                          |
| 500  | `INTERNAL_ERROR`   | Unexpected server error                                      |

`details` is present only when specific fields are at fault. A body-level rule (for example an empty PATCH) is
reported with `field: "(root)"`.

---

## Endpoints

### `GET /api/health`

```json
{ "status": "ok", "uptimeSeconds": 42 }
```

### `GET /api/products`

Lists products, optionally filtered and sorted.

| Query      | Values                                         | Default | Behavior                                                 |
| ---------- | ---------------------------------------------- | ------- | -------------------------------------------------------- |
| `search`   | string, ≤ 100 chars                            | none    | Case-insensitive substring match on name, SKU or supplier |
| `category` | string                                         | none    | Case-insensitive exact match                             |
| `status`   | `in_stock` \| `low_stock` \| `out_of_stock`    | none    | Filter by derived status                                 |
| `sort`     | `name` \| `price` \| `quantity` \| `updatedAt` | `name`  | Ties are broken by `id`                                  |
| `order`    | `asc` \| `desc`                                | `asc`   |                                                          |

Empty values (`?search=`) are treated as no filter.

```http
GET /api/products?category=Kitchen&sort=price&order=desc
```

```json
{
  "data": [
    {
      "id": "prd_ktch4003",
      "sku": "KTCH-4003",
      "name": "Pour-Over Coffee Kit",
      "category": "Kitchen",
      "price": 39.9,
      "quantity": 6,
      "reorderLevel": 8,
      "supplier": "Tailspin Home",
      "status": "low_stock",
      "createdAt": "2025-11-03T23:00:00.000Z",
      "updatedAt": "2025-11-18T06:00:00.000Z"
    }
  ],
  "meta": { "total": 1 }
}
```

### `GET /api/products/:id`

Returns `{ "data": Product }`, or `404`.

### `POST /api/products`

Creates a product. Returns `201` with `{ "data": Product }` and a `Location: /api/products/:id` header.

```json
{
  "sku": "ELEC-1006",
  "name": "Label Printer",
  "category": "Electronics",
  "price": 129.99,
  "quantity": 12,
  "reorderLevel": 4,
  "supplier": "Contoso Components"
}
```

All fields except `supplier` are required. Returns `409` if the SKU is taken.

### `PATCH /api/products/:id`

Partially updates a product. Send any subset of the create fields, with at least one field present.

```json
{ "price": 119.99, "reorderLevel": 6 }
```

Returns `{ "data": Product }`. Returns `404` for an unknown id and `409` if `sku` collides with another product.

### `POST /api/products/:id/adjust-stock`

Adds units to or removes units from the quantity on hand. `delta` is a non-zero integer.

```json
{ "delta": -3 }
```

Returns `{ "data": Product }`. Returns `400` if the result would be negative, and leaves the quantity unchanged.

### `GET /api/categories`

Distinct categories in alphabetical order.

```json
{ "data": ["Electronics", "Furniture", "Kitchen", "Office Supplies", "Shipping"] }
```

### `GET /api/stats`

Dashboard summary across all products. Unaffected by filters.

```json
{
  "data": {
    "totalProducts": 18,
    "totalUnits": 2041,
    "inventoryValue": 27793.15,
    "inStockCount": 12,
    "lowStockCount": 4,
    "outOfStockCount": 2,
    "categories": [
      { "category": "Electronics", "productCount": 5, "totalUnits": 203, "inventoryValue": 11974.44 }
    ]
  }
}
```

`inventoryValue` is the sum of `price × quantity`, rounded to cents. `categories` is sorted by
`inventoryValue` descending, then by name.

## Example session

```sh
curl -s localhost:4000/api/products?status=low_stock
curl -s -X POST localhost:4000/api/products \
  -H 'Content-Type: application/json' \
  -d '{"sku":"KTCH-4004","name":"Kettle","category":"Kitchen","price":45,"quantity":10,"reorderLevel":3}'
curl -s -X POST localhost:4000/api/products/prd_furn3002/adjust-stock \
  -H 'Content-Type: application/json' -d '{"delta":5}'
curl -s localhost:4000/api/stats
```
