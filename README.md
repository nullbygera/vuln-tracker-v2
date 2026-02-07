# VulnTracker — Vulnerability Management Tool

A Node.js/Express web application for tracking vulnerabilities discovered during penetration testing engagements. Features a dashboard with severity breakdowns, a filterable vulnerability list, detail views, and full CRUD via REST API.

## Setup

```bash
npm install
node seed.js      # Populate sample data (10 real-world-style vulns)
npm start          # http://localhost:3000
npm test           # Run test suite (requires server running)
```

## File Structure (10 files)

```
vulntracker/
├── server.js              # Express server + all routes + all helpers (~290 lines)
├── seed.js                # Data seeding script
├── test.js                # Test suite (29 tests)
├── package.json
├── data/
│   └── vulns.json         # Persistent JSON data store
├── public/
│   ├── styles.css         # Global styles
│   └── app.js             # Client-side JavaScript
└── views/
    ├── dashboard.ejs      # Dashboard with stats
    ├── vulns.ejs          # Vulnerability list + create form
    └── detail.ejs         # Individual vulnerability detail
```

## Acceptance Criteria

The test suite (`npm test`) has **29 tests** covering all routes and API endpoints. These tests must pass **before and after every refactoring step**. Run them to verify nothing breaks:

```bash
# Terminal 1
npm start

# Terminal 2
npm test
# Expected: 29/29 passed, 0 failed
```

## Refactoring Goal

The codebase works but has clear code quality issues:
- `server.js` is a ~290-line monolith mixing routing, business logic, data access, and helper functions
- Uses `var` everywhere, callback-based async, `for` loops, string concatenation
- No separation of concerns, repeated code patterns
- Client JS uses XHR and global functions
- Views repeat the sidebar HTML in every file

The refactoring should produce clean, well-organized code while keeping all 29 tests passing.

---

## Refactoring Prompts (12 turns)

### Turn 1 — Initial assessment and plan
"I have a Node.js vulnerability tracker app in this repo. The server.js file is a monolith with everything mixed together — routes, data access, helpers, validation. I want to refactor it into a clean architecture. Can you review the codebase, identify the main issues, and create a refactoring plan? Don't change any code yet, just give me the plan and then set up the folder structure we'll need (create empty directories for `routes/`, `services/`, `utils/`)."

### Turn 2 — Extract helper functions
"Let's start by extracting the helper functions out of server.js. The functions `formatDate`, `getSeverityWeight`, `getStatusLabel`, and `generateId` should move to a new file `utils/helpers.js`. Update server.js to import them from there. Run the tests to make sure nothing broke."

### Turn 3 — Extract data access layer
"Now extract the data access functions. Move `readVulns` and `writeVulns` from server.js into a new file `services/dataStore.js`. But while you're at it, convert them from callbacks to use Promises (async/await with fs.promises). Update server.js to use the new async versions — the route handlers will need to become async functions too. Run the tests after."

### Turn 4 — Extract page routes
"server.js still has all the route handlers mixed together. Extract the three page routes (GET `/`, GET `/vulns`, GET `/vulns/:id`) into `routes/pages.js` using express.Router(). Import helpers and dataStore from their new locations. In server.js, import the router and use `app.use('/', pagesRouter)`. Verify tests pass."

### Turn 5 — Extract API routes
"Now do the same for the API routes. Move POST `/api/vulns`, PUT `/api/vulns/:id`, DELETE `/api/vulns/:id`, and GET `/api/stats` into `routes/api.js`. Use express.Router() and mount it with `app.use('/api', apiRouter)` — remember to strip the `/api` prefix from the route definitions in the new file. Test again."

### Turn 6 — Replace var with const/let and use template literals
"Go through all the JavaScript files in the project (server.js, routes/, services/, utils/, and public/app.js) and modernize the syntax: replace all `var` with `const` or `let` as appropriate, and replace all string concatenation using `+` with template literals. Don't change any logic, just the syntax. Run tests."

### Turn 7 — Replace loops with array methods
"In routes/pages.js there are several `for` loops doing filtering, counting, and searching. Replace them with modern array methods: use `.filter()` for filtering, `.find()` for lookups, `.reduce()` for counting/aggregation, `.slice().sort()` for sorting. Also check routes/api.js for the same patterns. Run tests after each file."

### Turn 8 — Extract validation logic
"The POST and PUT handlers in routes/api.js have inline validation code. Create a `utils/validators.js` file with two functions: `validateCreateVuln(data)` and `validateUpdateVuln(data)`. Each should return `{ valid: true }` or `{ valid: false, errors: ['...'] }`. The create validator should check for required fields (title, severity, target, category) and valid severity values. The update validator should check that any provided severity is valid. Use these in the API routes. Run tests."

### Turn 9 — Extract sidebar to EJS partial
"The sidebar HTML is duplicated in all three view files (dashboard.ejs, vulns.ejs, detail.ejs). Create `views/partials/sidebar.ejs` that accepts an `activePage` variable to highlight the current nav link. Replace the duplicated sidebar in all three views with an EJS include. Verify the pages still render correctly by running the tests."

### Turn 10 — Create a VulnService class
"The business logic in the route handlers (calculating stats, filtering with multiple criteria, creating/updating vulns) should be in a service layer. Create `services/VulnService.js` with a class that has methods: `getAll()`, `findById(id)`, `create(data)`, `update(id, data)`, `delete(id)`, `getStats()`, and `getFiltered(filters)`. It should use dataStore internally. Update both route files to use VulnService instead of calling dataStore directly. Run tests."

### Turn 11 — Replace XHR with fetch in client code
"The client-side JavaScript in public/app.js uses XMLHttpRequest for all API calls. Refactor it to use the modern fetch API with async/await. Also replace the `for` loops with array methods and use `const`/`let` instead of `var`. The functions still need to be globally accessible for the onclick handlers in the HTML. Run the full test suite to verify the API interactions still work."

### Turn 12 — Final cleanup and verification
"Do a final review pass across all files. Make sure: (1) server.js is clean and only has Express setup, middleware, and router mounting — no business logic, (2) there are no remaining `var` declarations anywhere, (3) no callback-style async code remains in the backend, (4) no duplicated code between files. Fix anything you find. Then run the full test suite one final time and confirm all 29 tests pass."

---

## Expected Final Structure

```
vulntracker/
├── server.js              # Clean: just Express setup + middleware + router mounting
├── seed.js
├── test.js                # 29 tests, all passing
├── package.json
├── data/
│   └── vulns.json
├── routes/
│   ├── pages.js           # Page route handlers
│   └── api.js             # API route handlers
├── services/
│   ├── dataStore.js       # Async JSON read/write
│   └── VulnService.js     # Business logic
├── utils/
│   ├── helpers.js         # formatDate, getSeverityWeight, etc.
│   └── validators.js      # Input validation
├── public/
│   ├── styles.css
│   └── app.js             # Modern fetch-based client
└── views/
    ├── partials/
    │   └── sidebar.ejs
    ├── dashboard.ejs
    ├── vulns.ejs
    └── detail.ejs
```
