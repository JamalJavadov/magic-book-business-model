# Magic Story Manager

Local-only business management web app for book/product operations with rich customer and revenue statistics.

- No login/auth by design
- Backend: Java Spring Boot + MongoDB Atlas + GridFS image storage
- Frontend: React + TypeScript + Ant Design (orange admin panel)

## Monorepo Structure

- `/Users/camal/Documents/java projects/magic-story-manager/backend` Spring Boot API
- `/Users/camal/Documents/java projects/magic-story-manager/frontend` React admin panel

## Core Notes

- Mongo connection is read from environment variable `MONGODB_URI`.
- Spring config uses: `spring.data.mongodb.uri=${MONGODB_URI}`.
- Product cover images are uploaded as multipart and stored in MongoDB GridFS.
- On upload, image is compressed/resampled server-side:
  - Converted to JPEG
  - Max width 600px
  - Quality ~0.60

## Backend Run (Local)

1. Set environment variables:

```bash
export MONGODB_URI="mongodb+srv://<user>:<pass>@<cluster>/<db>?retryWrites=true&w=majority"
export CORS_ALLOWED_ORIGINS="http://localhost:5177,http://127.0.0.1:5177"
```

2. Start backend:

```bash
cd "/Users/camal/Documents/java projects/magic-story-manager/backend"
mvn spring-boot:run
```

- API base URL: `http://localhost:8097/api`
- Swagger UI: `http://localhost:8097/swagger-ui.html`

## Frontend Run (Local)

1. Install deps:

```bash
cd "/Users/camal/Documents/java projects/magic-story-manager/frontend"
npm install
```

2. Start dev server:

```bash
npm run dev
```

- Frontend URL: `http://localhost:5177`
- Default API base: `http://localhost:8097/api`

Optional override:

```bash
cd "/Users/camal/Documents/java projects/magic-story-manager/frontend"
echo 'VITE_API_BASE_URL=http://localhost:8097' > .env
```

## API Summary

### Customers

- `GET /api/customers?search=&page=&size=&sort=`
- `POST /api/customers`
- `GET /api/customers/{id}`
- `PUT /api/customers/{id}`
- `DELETE /api/customers/{id}`
- `GET /api/customers/{id}/products`

### Products

- `GET /api/products?search=&status=&customerId=&page=&size=&sort=`
- `POST /api/products`
- `GET /api/products/{id}`
- `PUT /api/products/{id}`
- `DELETE /api/products/{id}`
- `PATCH /api/products/{id}/status` body: `{ "status": "PENDING" | "SOLD" }`
- `PATCH /api/products/{id}/soldAt` body: `{ "soldAt": "YYYY-MM-DD" }`

### Cover Files (GridFS)

- `POST /api/products/{id}/cover` (multipart `file`)
- `GET /api/files/{fileId}`

### Statistics

- `GET /api/stats/overview?range=weekly|monthly|yearly&from=YYYY-MM-DD&to=YYYY-MM-DD&customerId=`
- `GET /api/stats/customer/{customerId}?from=YYYY-MM-DD&to=YYYY-MM-DD`

### Dev Seed Endpoint

Generate dummy customers/products for local testing:

- `POST /api/dev/seed?customers=15&products=80&clearExisting=false`

Examples:

```bash
curl -X POST "http://localhost:8097/api/dev/seed?customers=20&products=120&clearExisting=true"
```

## Implementation Guarantees

- No auth/login access restrictions.
- Customers searchable by `instagramName` and `whatsappNumber`.
- WhatsApp normalization supports `+994xxxxxxxxx` and local formats.
- Product `profit` persisted as `salePrice - costPrice`.
- Stats use `createdAt` window filtering.
- Core statistics are status-independent.
- New products are reflected in dashboard/statistics immediately after creation.
- Currency is fixed to `AZN`.
