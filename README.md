# Brymon Team Builder

[![CI](https://github.com/bryanarius/Brymon-Team-Builder/actions/workflows/ci.yml/badge.svg)](https://github.com/bryanarius/Brymon-Team-Builder/actions/workflows/ci.yml)

A full-stack Pokémon team builder: build, analyze, save, and share competitive teams, with a damage calculator, meta usage stats, and Pokémon Showdown import/export.

Built from scratch with a **custom PHP MVC framework** (no Laravel), **PostgreSQL**, **vanilla JavaScript**, and **React + TypeScript** islands.

**Live:** [brymonteambuilder.com](https://brymonteambuilder.com) · **Demo:** [1-minute video](https://github.com/user-attachments/assets/6bce48f9-8589-4ed3-afce-d1942e8dfa35) · **Status:** complete, in maintenance

[![Brymon demo video: building a team from a Showdown paste, team analysis, the damage calculator, meta stats, the Pokédex, and trainer search](docs/demo/brymon-demo-poster.png)](https://github.com/user-attachments/assets/6bce48f9-8589-4ed3-afce-d1942e8dfa35)

<details>
<summary><strong>More screenshots</strong></summary>

### Landing Page

A React island with Motion animations: this month's top 6 OU Pokémon from live usage stats, a Showdown import that plays as you scroll to it, feature rows with real pieces of the app, and the most-liked community teams.

![Brymon landing page hero with this month's top 6 OU Pokémon](docs/screenshots/home.png)

![Brymon landing page Showdown import demo](docs/screenshots/landing-showdown.png)

![Brymon landing page feature rows: defensive chart and damage calculator](docs/screenshots/landing-features.png)

![Brymon landing page community teams and closing call to action](docs/screenshots/landing-community.png)

### Team Builder

![Brymon Team Builder](docs/screenshots/team-builder1.png)

![Brymon Team Builder editing a Pokémon](docs/screenshots/team-builder2.png)

### Saved Teams

![Brymon Saved Teams](docs/screenshots/saved-teams.png)

### Team Analysis

![Brymon Team Analysis](docs/screenshots/team-analysis1.png)

![Brymon Team Analysis](docs/screenshots/team-analysis2.png)

![Brymon Defensive Coverage Chart](docs/screenshots/defensive-chart.png)

### Damage Calculator

![Brymon Damage Calculator](docs/screenshots/damage-calc.png)

### Meta Usage Stats

![Brymon Meta Usage Stats](docs/screenshots/meta.png)

### Pokédex

![Brymon Pokédex](docs/screenshots/pokedex.png)

![Brymon Pokédex detail panel](docs/screenshots/pokedex-detail.png)

### Dashboard Feed

![Brymon Dashboard](docs/screenshots/dashboard.png)

### Trainer Profile

![Brymon Trainer Profile](docs/screenshots/profile.png)

![Brymon Followers List](docs/screenshots/followers.png)

### Find Trainers

Results update as you type, and an empty search shows the trainers you opened recently.

![Brymon Trainer Search](docs/screenshots/trainer-search.png)

![Brymon Recent Searches](docs/screenshots/recent-searches.png)

### Notifications

![Brymon Notifications](docs/screenshots/notifications.png)

### Shared Team

![Brymon Shared Team](docs/screenshots/shared-team.png)

### Feedback and Bug Reports

![Brymon Feedback Form](docs/screenshots/feedback.png)

A failed Showdown import names the problem and can be reported in one click, with the paste attached.

![Brymon Showdown Import Error](docs/screenshots/import-error.png)

### Sign In and Sign Up

The form comes first on a phone. Passwords have Show / Hide, and sign up checks the password as you type, using the same rules as the server.

![Brymon sign in page](docs/screenshots/sign-in.png)

![Brymon sign up page with password hints](docs/screenshots/sign-up.png)

### About

![Brymon About page](docs/screenshots/about.png)

### On a Phone

![Brymon on a phone: landing page, profile, trainer search, and notifications](docs/screenshots/mobile.png)

</details>

---

## Highlights

- **Custom PHP MVC, no framework.** Routing, controllers, sessions, authentication, validation, and CSRF protection are written by hand, to learn what frameworks normally hide, and unit-tested.
- **PostgreSQL** through PDO prepared statements: transactions for multi-step writes, access to each user's data enforced in the query itself, and hand-written migrations that CI rebuilds from nothing on every push.
- **React + TypeScript islands.** The damage calculator, team analysis, and landing page were moved to React one page at a time, without a rewrite: `useReducer` with typed actions, split Context, custom hooks, and Motion animations that respect "reduce motion".
- **Security:** email verification, hashed expiring tokens, idle and absolute session timeouts, `HttpOnly` / `Secure` / `SameSite` session cookies, CSRF on every state-changing request, database-backed rate limiting on sign-in and every form that sends email, and security headers.
- **Tested at four levels, on every push:** PHPUnit (unit and PostgreSQL integration), Vitest with React Testing Library, Node's test runner, and Playwright end-to-end. Bugs players reported became regression tests.
- **Real integrations:** PokéAPI (REST and GraphQL), Smogon usage stats cached on the server, `@smogon/calc` (the engine behind Showdown's calculator), and Showdown team import/export.

---

## Features

- **Team Builder:** up to six Pokémon with regional forms, Mega Evolutions, abilities, items, natures, moves, EVs, and IVs, a live defensive coverage chart, and one-click "Popular Sets" from Smogon data.
- **Team Analysis:** shared weaknesses, immunities, move coverage, role balance, and an 18-type defensive chart.
- **Damage Calculator:** damage ranges and KO chances that match Showdown's, with weather, terrain, screens, boosts, and Tera types. Load any Pokémon from your saved teams.
- **Meta Usage Stats:** the 100 most-used Pokémon in nine formats, from OU to VGC, with their common moves, items, spreads, and teammates.
- **Pokédex:** search and filter every Pokémon by type, generation, region, and role.
- **Showdown Import/Export:** reads nicknames, gender markers, alternate and cosmetic forms, and Hidden Power types. Moves a Pokémon can't learn are left out and named. A failed import says what it couldn't read and can be reported in one click.
- **Social:** public and private teams with share links, likes and bookmarks from team cards, follows, follower lists, trainer profiles, and a dashboard whose sections scroll sideways and load more as you go.
- **Find Trainers:** results as you type, plus recent searches.
- **Notifications:** new followers and likes on your teams, with an unread badge.
- **Feedback:** bug reports and suggestions from every page, open to guests.

<details>
<summary><strong>Full feature list</strong></summary>

### Authentication

- Registration with email verification (and resending the verification email)
- Sign-in blocked until the email is verified
- Password reset by email
- Show / Hide on password fields, and password hints on sign up that use the server's rules
- Account settings: display name, bio, avatar, username, and password
- Password hashing, session regeneration after sign-in, and idle (1 hour) and absolute (8 hour) session timeouts

### Pokédex

- Live search by full or partial name, with several sort orders
- Filters by type, generation, region, role (physical or special attacker, wall, balanced, fast, powerhouse), and "has a Mega Evolution"
- Detail panel: official artwork, base stats, abilities, flavor text, evolution chain, and Mega Evolution links

### Team Builder

- Regional forms (Alolan, Galarian, Hisuian, Paldean)
- Mega Evolutions and Primal Reversions, with the Mega Stone equipped automatically
- Team names, notes, and nicknames
- Searchable held item and move selectors
- Nature selection with stat-effect hints
- EVs and IVs, base stats, and a live team summary
- A defensive coverage chart that accounts for abilities
- Popular Sets: the most-used moves, items, abilities, and EV spreads for the selected Pokémon in a chosen format

### Team Management and Analysis

- Create, view, edit, delete, search, and sort saved teams
- Shared weaknesses, immunities, type distribution, move coverage, resistance suggestions, and role balance

### Meta Usage Stats

- Formats: OU, Ubers, UU, RU, NU, PU, National Dex, Doubles OU, and VGC, each explained in plain language
- Per-Pokémon breakdown: moves, items, abilities, EV spreads, Tera types, and teammates
- Search and shareable URLs (`?format=gen9ou&pokemon=Kingambit`)

### Damage Calculator

- Attacker and defender: species, level, ability, item, nature, Tera type, status, EVs, IVs, and stat boosts
- Battle conditions: singles or doubles, weather, terrain, Reflect, Light Screen, Aurora Veil, and critical hits
- Swap attacker and defender, or open a Pokémon straight from its saved team page

### Social

- Public and private teams, with read-only share pages (`/p/{id}`)
- Likes, bookmarks, following, and trainer profiles (`/u/{username}`)
- Followers and following lists, with Follow / Follow back on every row
- Dashboard: teams from trainers you follow, your bookmarks, popular teams, and recent teams, each a sideways row that loads 24 more as you reach its end
- Trainer search (`/trainers`): results update as you type and still work without JavaScript; recent searches are saved per trainer, with remove and clear all
- Notifications (`/notifications`): new followers and team likes, with unread ones marked until you open the page

### Feedback

- Bug reports (what happened, what you expected, pasted text) and feature suggestions
- Saved to PostgreSQL and emailed to the maintainer
- Protected by CSRF, a hidden spam field, a per-session limit, and a pause on emails during a flood of reports

</details>

---

## Architecture

```text
Browser ──► public/index.php ──► Router ──► Controller ──► Model ──► PostgreSQL
                                                │
                                                └──► View (PHP template)

Browser JavaScript and React islands ──► PokéAPI
```

Every request goes through one front controller, which loads the environment, sets up the session cookie, and lets the hand-written `Router` dispatch to a controller. Models query PostgreSQL directly with prepared statements: there is no ORM. Team-building rules live in one place, `Validator::pokemonTeam`.

PHP renders every page. On the React pages, React renders into a single mount element, with data passed from PHP as embedded JSON. `app/Core/Vite.php` prints the bundle's script tags from Vite's manifest.

In production the app runs in Docker on Render, served by Apache with PHP, behind Cloudflare.

<details>
<summary><strong>MVC diagram, database design, and project structure</strong></summary>

### MVC Architecture

![Brymon MVC Architecture](docs/architecture/brymon-mvc.drawio.png)

### Database Design

Planned as an entity-relationship diagram before the persistence layer was written.

![Brymon ERD](docs/architecture/brymon-erd.png)

### Project Structure

```text
app/
  Controllers/     # Page, Auth, Account, Team, Profile, Dashboard, UsageStats, Feedback,
                   # Notification, Trainer, RecentSearch
  Core/            # Router, Auth, Csrf, Validator, RateLimiter, ClientIp, Database,
                   # Mailer, Config, Vite, UsageStats, PokemonName, RelativeTime
  Models/          # Team, User, Follow, TeamLike, TeamBookmark, Feedback,
                   # Notification, RecentSearch
  Views/           # templates grouped by feature, plus shared layouts
docker/            # Apache and PHP settings for the production image
docs/database/     # starting schema, migrations, and seed data
public/
  css/             # stylesheets for each feature, plus design tokens
  js/              # vanilla JavaScript, one file per feature area
  index.php        # front controller
resources/ts/
  calc/            # damage calculator island (reducer, context, panels)
  analysis/        # team analysis island (calculations, hook, panel)
  landing/         # landing page island (hero, Showdown demo, feature visuals)
  components/      # shared React components
routes/web.php
scripts/           # create-database-schema.sh
tests/
  Unit/  Integration/  TS/  JS/  E2E/
```

</details>

---

## Key Engineering Decisions

- **A hand-written framework instead of Laravel.** The point was to understand routing, sessions, and CSRF by building them. The cost is that every one of them is mine to secure, so the router, CSRF tokens, and session timeouts have their own unit tests, including the exact timeout boundaries.
- **Ownership checked in SQL, not in PHP.** Team queries take the user id (`findByIdAndUserId`), so a missing check returns nothing instead of someone else's team. Integration tests try to read and delete other users' teams.
- **React islands instead of a rewrite.** React went only where a page holds a lot of state (the calculator, team analysis, the animated landing page), one page at a time, with PHP still rendering everything else. Small scripts stayed vanilla JavaScript.
- **Usage stats trimmed and cached on the server.** Smogon's file for a format is about 3 MB; the server keeps the top 100 Pokémon, caches them for a day, and serves the stale copy if the source is down. The home page reads only the cache, so it never waits on the download; if the cache is empty, the browser asks for the top six (10 KB instead of 178 KB).
- **Rate limits in the database, not the session.** An attacker controls their own cookies, so a session-based limit can be skipped by not sending one back. Attempts are counted in PostgreSQL under SHA-256 hashes of the email or IP, so the table never stores either.
- **Apache instead of PHP's built-in server.** Production first ran `php -S`, which handles one request at a time: while one page waited on a slow download, everyone else waited too (0.53 s for a page in a test, against 0.004 s on Apache). Verified in Docker before deploying.
- **The schema rebuilt from migrations in CI.** A script builds the database from the starting schema plus every migration, and CI runs PHPUnit on a fresh PostgreSQL 17 built that way, so a broken migration fails the build instead of the next person's setup.
- **Offset pagination with a stable order.** The dashboard loads more teams with `LIMIT`/`OFFSET`, ordered with the team id as a final tiebreaker so pages never repeat or skip a team that ties on likes. Keyset pagination would avoid shifting when likes change mid-scroll, but is awkward for "most liked" ordering; the page also drops any duplicate card.

---

## Security

| Concern | How it's handled |
| --- | --- |
| Passwords | `password_hash` / `password_verify`; a wrong email takes as long as a wrong password, so timing doesn't reveal which emails have accounts |
| Sessions | `HttpOnly`, `Secure` (production), and `SameSite=Lax` cookie; strict mode (no planted session ids); new session id at sign-in; 1-hour idle and 8-hour absolute timeouts |
| CSRF | Per-session token on every state-changing request: a form field, or the `X-CSRF-Token` header for JSON endpoints |
| Brute force and email abuse | 5 failed sign-ins per account per 15 minutes (100 per IP); 3 reset or verification emails per address per hour (10 per IP); 5 new accounts per IP per hour |
| Account discovery | Password reset and resend verification look the same whether or not the account exists, even past their limits |
| Authorization | Team reads and writes are scoped to the owner in the SQL itself |
| Input | Server-side validation of every team field (slots, EVs, IVs, and the text of abilities, items, moves, natures, and nicknames); prepared statements only |
| Output | Templates escape with `htmlspecialchars`; embedded JSON uses `JSON_HEX_TAG` so data can't close its `<script>` tag |
| Headers | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`; PHP and Apache versions hidden |
| Tokens | Verification and reset tokens are random, stored only as hashes, and expire (24 hours and 1 hour) |

---

## Tech Stack

| Layer      | Technology                                                           |
| ---------- | -------------------------------------------------------------------- |
| Backend    | PHP 8.5, custom MVC, PDO                                             |
| Database   | PostgreSQL                                                           |
| Frontend   | HTML, CSS, vanilla JavaScript, React, TypeScript, Motion, Vite       |
| APIs       | PokéAPI (REST + GraphQL), Smogon usage stats, `@smogon/calc`, Resend |
| Testing    | PHPUnit, Vitest, React Testing Library, Node test runner, Playwright |
| CI / CD    | GitHub Actions; Docker (Apache + PHP) on Render, behind Cloudflare   |
| Design     | Figma                                                                |

---

## Run It Locally

You'll need PHP 8.4 or newer (production uses 8.5) with `pdo_pgsql`, Composer, PostgreSQL, Node.js 22, and npm.

```bash
git clone https://github.com/bryanarius/Brymon-Team-Builder.git
cd Brymon-Team-Builder

composer install
npm install
npm run build          # compiles the React + TypeScript islands

cp .env.example .env   # then add your PostgreSQL and Resend settings
```

Create an empty PostgreSQL database and build the schema: the starting tables in `docs/database/brymon-erd.sql`, then every migration in `docs/database/migrations/` in order. A script does both (it connects with psql's usual `PGHOST`, `PGUSER`, `PGPASSWORD` settings):

```bash
createdb brymon
scripts/create-database-schema.sh brymon

# Optional: 12 demo trainers with 29 teams (all sign in with DemoPass123!)
psql -d brymon -f docs/database/seed-demo.sql
```

Then start the server:

```bash
php -S localhost:8000 -t public
```

<details>
<summary><strong>Environment variables</strong></summary>

```env
APP_ENV=development
APP_URL=http://localhost:8000

DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=brymon
DB_USER=your_username
DB_PASSWORD=your_password

RESEND_API_KEY=your_resend_api_key
MAIL_FROM=noreply@yourdomain.com
FEEDBACK_EMAIL=you@example.com
```

- `APP_ENV` other than `production` sends the session cookie without `Secure`, since local development is plain HTTP.
- `APP_URL` builds the links in verification and password reset emails.
- `RESEND_API_KEY` and `MAIL_FROM` send email through [Resend](https://resend.com). `MAIL_FROM`'s domain must be verified in Resend.
- `FEEDBACK_EMAIL` receives bug reports and suggestions. Leave it empty to only save them to the database.
- For React development with instant reloads, run `npm run dev` and set `VITE_DEV_SERVER=http://localhost:5173`.

</details>

---

## Testing

```bash
./vendor/bin/phpunit   # unit tests, plus integration tests against a real PostgreSQL database
npm test               # all the JavaScript tests: both commands below
npm run test:ts        # Vitest + React Testing Library
npm run test:js        # Node test runner for the vanilla JavaScript
npx playwright test    # end-to-end tests (start the PHP server first)
```

**PHPUnit** uses a separate `brymon_test` database, configured in `.env.testing`, so it never touches development or production data:

```bash
createdb brymon_test && scripts/create-database-schema.sh brymon_test
```

**Playwright** runs against the app at `http://localhost:8000` (or `BASE_URL`), using the demo trainers and an E2E account:

```bash
psql -d brymon -f docs/database/seed-demo.sql
psql -d brymon -f docs/database/seed-e2e.sql
```

**CI:** GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs the type-check, build, Vitest, node:test, and PHPUnit on every push and pull request, with PHPUnit on a fresh PostgreSQL 17 built by the schema script. Playwright runs locally (see Known Limitations).

What the tests cover:

- **Core:** routing, CSRF tokens, session timeouts to the second, and rate limiting against the real table.
- **Ownership:** one user can't read or delete another user's team.
- **Validation:** every team rule, including rejected text such as markup in an item name.
- **Accounts:** verification and reset tokens are hashed and expire; sign-in locks after repeated failures.
- **Social:** follows, likes, and bookmarks can't be duplicated; dashboard pages never repeat or skip a team.
- **Showdown import:** real teams that players reported broken are kept as fixtures.
- **End to end:** building, saving, sharing, and analyzing teams, the calculator, search, notifications, and no sideways scrolling on phones.

---

## Known Limitations

- **Playwright isn't in CI.** It needs a seeded database and a running server; the suite passes locally on a database built from scratch with the two seed files.
- **The usage-stats cache lives on the container's disk,** so a restart or deploy empties it. The first visitor's browser refills it, and the meta page downloads it on demand.
- **Pokémon data comes from PokéAPI in the browser.** If PokéAPI is down, the builder and Pokédex can't load species data; saved teams still open.
- **`public/js/team-builder.js` is about 2,200 lines** of vanilla JavaScript. It's the obvious next candidate to split up or move to React.
- **Sets don't store gender or Tera type.** The Showdown import reads gender markers but doesn't keep them.
- **Per-IP rate limits trust Cloudflare's `CF-Connecting-IP` header.** A request sent straight to the host, skipping Cloudflare, could fake it; the per-account limits don't depend on the IP.
- **Existing databases get new migrations by hand.** There's a script to build a new database, but no migration runner.

---

## Design Process

Designed in Figma before any code was written: a user flow, then low-fidelity wireframes, then high-fidelity mockups, then the finished build.

<table>
  <tr>
    <th>Wireframe</th>
    <th>Mockup</th>
    <th>Built</th>
  </tr>
  <tr>
    <td><img src="docs/low-fi/team-builder.png" alt="Team Builder wireframe"></td>
    <td><img src="docs/high-fi/team-builder.png" alt="Team Builder mockup"></td>
    <td><img src="docs/screenshots/team-builder1.png" alt="Team Builder as built"></td>
  </tr>
</table>

<details>
<summary><strong>See the user flow, all wireframes, and all mockups</strong></summary>

### User Flow

How a user moves through sign-up, building a team, configuring Pokémon, and managing saved teams.

![Brymon User Flow](docs/low-fi/user-flow.png)

### Low-Fidelity Wireframes

Page structure, information hierarchy, and the main interactions, before any visual design.

**Home**

![Brymon Low-Fidelity Home](docs/low-fi/home-page.png)

**Team Builder**

![Brymon Low-Fidelity Team Builder](docs/low-fi/team-builder.png)

**Pokémon Editor**

![Brymon Low-Fidelity Pokémon Editor](docs/low-fi/pokemon-editor.png)

**Saved Teams**

![Brymon Low-Fidelity Saved Teams](docs/low-fi/saved-pokemon.png)

### High-Fidelity Mockups

The visual design system: layout, typography, spacing, and component styles.

**Home**

![Brymon High-Fidelity Home](docs/high-fi/home.png)

**Team Builder**

![Brymon High-Fidelity Team Builder](docs/high-fi/team-builder.png)

**Saved Teams**

![Brymon High-Fidelity Saved Teams](docs/high-fi/saved-teams.png)

**About**

![Brymon High-Fidelity About](docs/high-fi/about.png)

</details>

---

## Project Status

Brymon is complete and in maintenance: bug fixes, security updates, and keeping its Pokémon data current.

- **Version 1 (Summer 2026):** custom MVC, authentication, team building, analysis, Showdown import/export, testing, deployment
- **Version 2 (September 2026):** email verification, password reset, Pokédex, public teams, likes, follows, profiles, feed, accessibility improvements
- **Version 2.1 (November 2026):** player-requested regional forms, Mega Evolutions, coverage chart, meta usage stats, damage calculator
- **Version 3 (December 2026):** React + TypeScript islands, feedback, follower lists, notifications, trainer search, bookmarks, the dashboard rows, then hardening: rate limiting, cookie and header security, stricter validation, unit tests for the core, CI, and Apache in production

---

## Lessons Learned

- **Frameworks make more sense after building one.** Writing the router, sessions, and CSRF protection by hand showed what Laravel is doing behind the scenes, and what each piece has to defend against.
- **Check access in the query, not after it.** Filtering by `user_id` in SQL means a forgotten check can't expose someone else's team.
- **Choose state tools by how state flows.** The calculator moved from many `useState` calls to `useReducer` with split Context once several panels needed the same state.
- **Measure before optimizing.** Splitting the calculator bundle with `React.lazy` only delayed the page, so I skipped it. Moving to Apache, by contrast, measurably stopped one slow request from blocking everyone.
- **Test where production differs.** A query passed every local test on PHP 8.5 and failed in production on 8.3, where PDO parsed `\'` differently. Production now runs the same PHP version as development.
- **Player bug reports make the best tests.** Each broken Showdown import became a fixture, so the same bug can't return unnoticed.

---

## Acknowledgements

Pokémon data and artwork come from [PokéAPI](https://pokeapi.co/); usage statistics from [Smogon](https://www.smogon.com/stats/) via pkmn.github.io; damage calculations from [`@smogon/calc`](https://github.com/smogon/damage-calc); sprites on the home page from [Pokémon Showdown](https://pokemonshowdown.com/). Brymon is a fan-made portfolio project and is not affiliated with or endorsed by Nintendo, Game Freak, Creatures Inc., or The Pokémon Company. Pokémon and all related trademarks belong to their respective owners.

## License

MIT
