# FreshRoots Cooperative

Course project (semestral work): a web marketplace connecting local farmers near Prague with consumers.
It has two sides: a shop and account for customers, and a portal for farmers.

## Files

| File | What it is |
|---|---|
| `FreshRoots_Cooperative.html` | Main app (single page, hash routing) |
| `login.html` | Log in / register for customers and farmers |
| `presentation.html` | Interactive slide deck for the final semestral project presentation (← → keys, F = full screen) |
| `evaluation.html` | Exercise 6: expert usability evaluation (heuristic evaluation, cognitive walkthrough, golden rules) with screenshots in `img/eval/` |
| `i18n.js` | All UI text in 7 languages (EN, CS, DE, 简体中文, 繁體中文, Українська, Tiếng Việt) |
| `auth.js` | Accounts and login: customer / farmer roles, salted + hashed passwords, session check |
| `data.js` | Demo farms, products, stock, demo accounts and seed orders |
| `script.js` | App logic (cart, filters, map, checkout, account, farmer portal) |
| `style.css` | Styles (responsive) |
| `_backup_original/` | The original paper-prototype version |

## Routes

| Route | Page |
|---|---|
| `#/home`, `#/browse`, `#/map`, `#/farm/:id` | Shop |
| `#/cart`, `#/checkout`, `#/order/:id` | Cart and checkout |
| `#/account/orders`, `/follows`, `/messages`, `/profile` | Customer account |
| `#/farmer/overview`, `/products`, `/orders`, `/messages` | Farmer portal |

## Demo logins

| Role | E-mail | Password |
|---|---|---|
| Customer | `anna@example.com` | `demo123` |
| Farmer (Green Valley Farm) | `hello@greenvalley.example` | `farm123` |

Every farm can log in with its own e-mail (shown on the farm page) and `farm123`.

Shortcuts without typing a password, used by the slide deck:
`FreshRoots_Cooperative.html?demo=customer#/account` and `FreshRoots_Cooperative.html?demo=farmer#/farmer`.

## Run

Open `FreshRoots_Cooperative.html` or `presentation.html` in a browser. No build step and no server needed.
All data (cart, stock, orders, messages, accounts, language) is stored in the browser's `localStorage`.
Use **Reset demo data** in the farmer portal to restore the starting state before a presentation.

Register at `login.html#register` (choose **Customer** or **Farmer**). A farmer also enters farm name, phone, distance and
product types; the farm then appears in the shop and on the map, and the farmer lands in the farmer portal.
Farmers cannot check out, and customers cannot open the farmer portal. `login.html#register-farmer` opens the form with Farmer selected.

> Prototype only: accounts live in this browser's `localStorage`. Passwords are stored as salted, stretched SHA-256
> hashes (never in plain text), but a real product would keep accounts on a server.
