# Mageplaza OSC Demo — API tests

Cypress tests for the [OSC Ultimate Demo](https://osc-ultimate-demo.mageplaza.com/) store. They hit the Magento 2 REST API for **customer registration** and **login**.

## Quick start

```bash
npm install
npm run test:api
```

You need **Node 18+**, **npm**, and **Google Chrome**. Tests talk to the live demo site over HTTPS.

## Running tests

| Command | What it does |
|--------|--------------|
| `npm run test:api` | All API specs in headless Chrome |
| `npm run test:registration` | Registration spec only |
| `npm run test:login` | Login spec only |
| `npm run cy:open` | Interactive runner — best for debugging |

The login spec creates its own test user in `before()`, so you can run it on its own. It still needs session setup to succeed first.

Prefer the `test:*` scripts over `npm run cy:run` — they pin Chrome, which this project expects.

**Interactive runner:** `npm run cy:open` → E2E Testing → Chrome → pick a spec under `cypress/e2e/api/`.

**Headed Chrome** (useful when Cloudflare shows up):

```bash
npx cypress run --browser chrome --headed --spec "cypress/e2e/api/registration.cy.js"
```

Failed tests save screenshots to `cypress/screenshots/`.

## What's covered

### Registration — `cypress/e2e/api/registration.cy.js`

- Creates an account with valid data
- Rejects duplicate email, missing fields, bad email format, weak password
- Checks email availability before and after registration

### Login — `cypress/e2e/api/login.cy.js`

- Returns a token for valid credentials
- Rejects bad password, unknown email, missing username/password
- Fetches profile with a Bearer token; rejects invalid tokens

## Endpoints

Base URL: `https://osc-ultimate-demo.mageplaza.com`

| Feature | Method | Path |
|---------|--------|------|
| Register | POST | `/rest/default/V1/customers` |
| Email available? | POST | `/rest/default/V1/customers/isEmailAvailable` |
| Login | POST | `/rest/default/V1/integration/customer/token` |
| Profile | GET | `/rest/default/V1/customers/me` |

## Project layout

```
├── cypress/
│   ├── e2e/api/
│   │   ├── registration.cy.js
│   │   └── login.cy.js
│   ├── fixtures/customer.json   # sample valid/invalid payloads
│   ├── support/
│   │   ├── commands.js          # apiRequest, registerCustomer, etc.
│   │   └── e2e.js
│   └── screenshots/             # created on failure
├── cypress.config.js
├── package.json
└── README.md
```

## How it works

This is a Magento 2 storefront. Tests call the standard customer REST endpoints under `/rest/default/V1/`.

Each spec visits the storefront once (`cy.establishSession()`) so Cloudflare cookies are in place. API calls then go through `window.fetch()` in the browser — not `cy.request()` from Node. We tried `cy.request()` early on; Cloudflare blocked it with 403 every time because those requests don't carry the browser session.

Registration tests generate unique emails at runtime (`cypress.user.<timestamp>.<random>@mailinator.com`) so runs don't step on each other. Default password is `Test@123456` (meets Magento's complexity rules).

`cypress.config.js` launches Chromium with `--disable-blink-features=AutomationControlled` to look a bit less like a bot. Negative tests accept 400/401/403 depending on how Magento responds.

## Cloudflare

The demo site is behind Cloudflare. Automated browsers sometimes get stuck on **"Just a moment..."** instead of the store.

**You'll know it's happening when:**
- `establishSession()` times out on the page title
- API calls return **403** with HTML instead of JSON
- Everything fails in `before()` before individual tests run

**Things that often help:**
- `npm run cy:open` — complete the challenge manually if prompted
- Headed Chrome (command above)
- A residential network instead of datacenter CI

There's no mock mode — tests need the live site. Cloud CI without an allowlisted IP will probably fail at session setup. Registered accounts also stick around on the demo store (duplicate-email tests expect that).

## Config (`cypress.config.js`)

| Key | Value |
|-----|-------|
| `baseUrl` | `https://osc-ultimate-demo.mageplaza.com` |
| `env.apiPrefix` | `/rest/default/V1` |
| `env.defaultPassword` | `Test@123456` |
| `defaultCommandTimeout` | 15s |
| `requestTimeout` | 30s |

Custom commands in `cypress/support/commands.js`:

- `cy.establishSession()` — visit storefront, wait out Cloudflare
- `cy.apiRequest({ method, path, body, headers })` — REST call via browser `fetch`
- `cy.buildCustomerPayload(overrides)` — unique email + payload
- `cy.registerCustomer(payload)` — POST `/customers`
- `cy.loginCustomer(username, password)` — POST token endpoint

## Troubleshooting

| Problem | Try this |
|---------|----------|
| Stuck on "Just a moment..." | `cy:open` or headed Chrome; different network |
| `expected 403 to equal 200` | Session didn't establish — fix Cloudflare first |
| Chrome not found | Install Google Chrome |
| Login tests all skipped | Registration in `before()` failed — fix session/setup |
| Response is HTML, not JSON | Cloudflare interstitial — see above |
