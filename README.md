# Softlend Backend API

REST API for the Softlend fintech platform — customer credit profiles, credit gap management, and score-gated loan offers.

**Stack:** Node.js · Express · MySQL · mysql2

---

## Setup

### 1. Prerequisites

- Node.js ≥ 18
- MySQL ≥ 8 running locally (or any accessible host)

### 2. Clone and install

```bash
git clone <your-repo-url>
cd softlend-backend
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your MySQL credentials:

```
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=softlend
```

### 4. Run migrations

This creates the database and all three tables in one command:

```bash
mysql -u root -p < migrations/001_init.sql
```

### 5. Start the server

```bash
# Production
npm start

# Development (auto-restart on changes)
npm run dev
```

The API will be available at `http://localhost:3000`.

---

## API Reference

All error responses follow the format:
```json
{ "error": "Human-readable message", "code": "SNAKE_CASE_CODE" }
```

### Customers

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/customers` | Create a customer |
| `POST` | `/customers/:id/credit-score` | Update CIBIL score |
| `POST` | `/customers/:id/credit-gaps` | Add a credit gap |
| `GET`  | `/customers/:id/credit-profile` | Full credit profile |
| `GET`  | `/customers/:id/improvement-summary` | Score recovery summary (bonus) |
| `POST` | `/customers/:id/offers` | Create an offer |
| `GET`  | `/customers/:id/offers` | List offers (supports `?locked=true|false`) |

### Credit Gaps

| Method | Endpoint | Description |
|--------|----------|-------------|
| `PATCH` | `/credit-gaps/:id/resolve` | Mark a gap as resolved |

### Offers

| Method | Endpoint | Description |
|--------|----------|-------------|
| `PATCH` | `/offers/:id/status` | Transition offer status |
| `GET`   | `/offers/:id/emi` | Calculate EMI (no DB write) |

---

## Key Logic

**Score gating:** When listing offers, each offer gets a `locked: true/false` field. An offer is locked when `customer.cibil_score < offer.min_score_required`. A locked offer cannot be moved to `active` status.

**Status machine:** `pending → active → disbursed` only. No skipping, no reversals.

**EMI formula:**
```
EMI = [P × r × (1+r)^n] / [(1+r)^n - 1]
r = interest_rate / 12 / 100
n = tenure_months
```

**Potential score:** `cibil_score + sum(estimated_score_gain of all open gaps)` — shown in the credit profile.

---

## Component Structure

```
softlend-backend/
├── server.js               Entry point — registers middleware and routes
├── migrations/
│   └── 001_init.sql        Creates database + all tables
├── postman/
│   └── softlend.postman_collection.json
└── src/
    ├── config/
    │   └── db.js           mysql2 connection pool
    ├── routes/
    │   ├── customers.js    /customers/* routes
    │   ├── creditGaps.js   /credit-gaps/* routes
    │   └── offers.js       /offers/* routes
    ├── controllers/
    │   ├── customers.js    Customer + credit profile business logic
    │   ├── creditGaps.js   Gap creation and resolution logic
    │   └── offers.js       Offer management, score-gating, EMI calc
    ├── helpers/
    │   ├── validators.js   PAN and mobile validation
    │   └── emiCalculator.js Pure EMI formula
    └── middleware/
        ├── errorHandler.js Global error handler (consistent JSON errors)
        └── logger.js       Request logger — [timestamp] METHOD /path STATUS Xms
```

---

## Postman Usage

1. Open Postman → Import → select `postman/softlend.postman_collection.json`
2. The collection uses a `base_url` variable set to `http://localhost:3000` — change it if your port differs
3. Run requests in order: create a customer first, then update their score, add gaps, create offers
4. Update the `customer_id`, `gap_id`, and `offer_id` collection variables after each creation step

---

## Bonus Features

- **Request logger** — every request logs `[2024-01-15 10:32:01] POST /customers 201 12ms` to stdout
- **Improvement summary** — `GET /customers/:id/improvement-summary` returns gaps resolved, score points recovered, and remaining potential gain
