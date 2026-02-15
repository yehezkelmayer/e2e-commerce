# E2E Commerce

A web application for automating e-commerce checkout flows using Playwright.
Educational project demonstrating end-to-end browser automation.

## Project Structure

```
cert-web-automation/
├── client/           # React + Vite + TypeScript frontend
│   └── src/
│       ├── components/   # UI components (SearchForm, ProductCard, etc.)
│       ├── services/     # API service layer
│       └── types/        # TypeScript type definitions
├── server/           # Node.js + Express + TypeScript backend
│   └── src/
│       ├── api/          # REST API routes
│       ├── automation/   # Playwright automation modules
│       ├── domain/       # Domain types and business logic
│       └── utils/        # Logger and utilities
└── screenshots/      # Automation screenshots output
```

## Prerequisites

- Node.js >= 18.0.0
- npm or yarn

## Installation

### Server

```bash
cd server
npm install
npx playwright install chromium
```

### Client

```bash
cd client
npm install
```

## Running the Application

### Development Mode

**Terminal 1 - Start the server:**

```bash
cd server
npm run dev
```

Server runs at: http://localhost:3001

**Terminal 2 - Start the client:**

```bash
cd client
npm run dev
```

Client runs at: http://localhost:5173

### Production Build

**Server:**

```bash
cd server
npm run build
npm start
```

**Client:**

```bash
cd client
npm run build
npm run preview
```

## Usage

1. Open the client at http://localhost:5173
2. Enter a search query (e.g., "tshirt", "dress", "jeans")
3. Optionally set a maximum price filter
4. Click "Search" to find products
5. Browse the search results
6. Click "Buy Now" on a product to start the automated purchase flow
7. Watch the real-time progress via WebSocket logs
8. View the final screenshot upon successful completion

## API Endpoints

| Method | Endpoint                     | Description               |
| ------ | ---------------------------- | ------------------------- |
| GET    | `/api/health`                | Health check              |
| GET    | `/api/screenshots`           | List all screenshots      |
| GET    | `/api/screenshots/:filename` | Get a specific screenshot |

## WebSocket Messages

**Client to Server:**

- `START_SEARCH`: Begin product search
- `START_PURCHASE`: Begin purchase automation for a selected product

**Server to Client:**

- Progress logs with `step`, `status`, `message`
- `SEARCH_COMPLETE`: Search results
- `PURCHASE_COMPLETE`: Purchase result with screenshot path
- `ERROR`: Error details

## Automation Steps

1. **BROWSER_LAUNCH** - Launch Chromium browser
2. **LOGIN** - Skip (not required for target site)
3. **NAVIGATE_TO_CATALOG** - Go to products page
4. **EXECUTE_SEARCH** - Search for products
5. **EXTRACT_RESULTS** - Extract product data
6. **SELECT_PRODUCT** - Select based on policy (FIRST/CHEAPEST/MOST_EXPENSIVE)
7. **ADD_TO_CART** - Add selected product to cart
8. **GO_TO_CHECKOUT** - Navigate to checkout (with user registration if needed)
9. **FILL_SHIPPING_DETAILS** - Fill shipping and place order
10. **TAKE_SCREENSHOT** - Capture final confirmation screenshot

## Running Tests

### Unit Tests

```bash
cd server
npm test
```

### E2E Tests

```bash
cd server
npm run test:e2e
```

## Technologies

### Frontend

- React 18
- Vite
- TypeScript
- Material-UI (MUI)
- WebSocket (native)

### Backend

- Node.js
- Express
- TypeScript
- Playwright
- WebSocket (ws)

## Target Site

This automation is designed to work with [Automation Exercise](https://automationexercise.com/) - a demo e-commerce site for testing purposes.

## Configuration

Copy `.env.example` to `.env` in the server directory and configure as needed:

```bash
cd server
cp .env.example .env
```

### Environment Variables

| Variable           | Description                    | Default                          |
| ------------------ | ------------------------------ | -------------------------------- |
| `PORT`             | Server port                    | `3001`                           |
| `NODE_ENV`         | Environment mode               | `development`                    |
| `TARGET_SITE_URL`  | Target e-commerce site URL     | `https://automationexercise.com` |
| `TARGET_SITE_NAME` | Target site display name       | `Automation Exercise`            |
| `HEADLESS`         | Run browser in headless mode   | `true`                           |
| `CLIENT_URL`       | Allowed CORS origin for client | `http://localhost:5173`          |
| `LOG_FORMAT`       | Log format (`text` or `json`)  | `text`                           |

### Test User Credentials

| Variable             | Description                            | Default      |
| -------------------- | -------------------------------------- | ------------ |
| `TEST_USER_PASSWORD` | Password for auto-generated test users | `Test@12345` |

### Test Payment Details (fake card for demo site)

| Variable               | Description          | Default            |
| ---------------------- | -------------------- | ------------------ |
| `PAYMENT_NAME_ON_CARD` | Name on payment card | `Test User`        |
| `PAYMENT_CARD_NUMBER`  | Card number          | `4100000000000000` |
| `PAYMENT_CVC`          | Card CVC             | `123`              |
| `PAYMENT_EXPIRY_MONTH` | Card expiry month    | `12`               |
| `PAYMENT_EXPIRY_YEAR`  | Card expiry year     | `2025`             |

### Test Shipping Details

| Variable              | Description     | Default           |
| --------------------- | --------------- | ----------------- |
| `SHIPPING_FIRST_NAME` | First name      | `Test`            |
| `SHIPPING_LAST_NAME`  | Last name       | `User`            |
| `SHIPPING_COMPANY`    | Company name    | `Test Company`    |
| `SHIPPING_ADDRESS`    | Street address  | `123 Test Street` |
| `SHIPPING_COUNTRY`    | Country         | `United States`   |
| `SHIPPING_STATE`      | State/Province  | `California`      |
| `SHIPPING_CITY`       | City            | `Los Angeles`     |
| `SHIPPING_ZIPCODE`    | ZIP/Postal code | `90001`           |
| `SHIPPING_PHONE`      | Phone number    | `1234567890`      |

## Troubleshooting

### Common Issues

1. **"Cart is empty after adding product"**

   - The modal after adding to cart may not have been handled correctly
   - Check that ads are not blocking button clicks

2. **Ads blocking buttons**

   - The automation hides ad elements automatically
   - Uses `force: true` on button clicks to bypass overlays

3. **WebSocket connection error**
   - Ensure the server is running on port 3001
   - Check for firewall or proxy issues
