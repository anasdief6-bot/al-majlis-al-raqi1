# المجلس الراقي (Al-Majlis Al-Raqi)

Luxury furniture e-commerce site — HTML/CSS/JS frontend (RTL Arabic), Node.js/Express backend,
MongoDB database, deployable on Vercel. Includes a password-protected admin panel for managing
products, prices, and categories.

```
├── api/index.js         # Express app — all API routes (Vercel serverless function)
├── lib/db.js             # Cached MongoDB connection for serverless
├── models/                # Mongoose schemas (Product, Category)
├── public/                 # Frontend: index.html, admin.html, css/, js/
├── scripts/seed.js       # Seeds the 4 default categories + sample products
├── local-server.js      # Local dev server only (not used on Vercel)
├── vercel.json
└── package.json
```

## 1. Prerequisites

- Node.js 18+
- A free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) account
- A free [Vercel](https://vercel.com/signup) account
- Git

## 2. Set up MongoDB Atlas

1. Create a free cluster (the M0 free tier is enough to start).
2. Under **Database Access**, create a database user with a username/password.
3. Under **Network Access**, add `0.0.0.0/0` (allow access from anywhere) so Vercel's
   serverless functions can reach it.
4. Click **Connect → Drivers**, copy the connection string. It looks like:
   ```
   mongodb+srv://<username>:<password>@<cluster-url>/?retryWrites=true&w=majority
   ```
5. Add a database name to the path, e.g. `.../al-majlis-al-raqi?retryWrites=true&w=majority`.

## 3. Run locally

```bash
npm install
cp .env.example .env
# then edit .env and paste your MONGODB_URI

npm run seed   # creates the 4 default categories (Bedrooms, Living Rooms, Dining Rooms, Offices)
               # + a few sample products so the storefront isn't empty
npm run dev    # starts http://localhost:3000
```

Visit `http://localhost:3000` for the storefront and `http://localhost:3000/admin` for the
admin panel (default password: `1234` — see the security note below).

## 4. Deploy to Vercel

**Option A — Vercel CLI**
```bash
npm i -g vercel
vercel login
vercel            # first deploy (follow the prompts)
vercel --prod     # promote to production
```

**Option B — Git + Vercel dashboard**
1. Push this project to a GitHub/GitLab/Bitbucket repo.
2. In the [Vercel dashboard](https://vercel.com/new), import that repo.
3. Vercel auto-detects the `api/` folder as serverless functions and serves `public/` as
   static files via `vercel.json` — no extra build configuration is needed.

**Environment variables** — in the Vercel project → **Settings → Environment Variables**, add:

| Key | Value |
|---|---|
| `MONGODB_URI` | your Atlas connection string from step 2 |
| `ADMIN_PASSWORD` | a real password (see security note) |
| `ADMIN_JWT_SECRET` | a long random string, e.g. output of `openssl rand -hex 32` |

Redeploy after adding/changing environment variables.

Once deployed, run the seed script once against your production database (locally, with
`.env` pointed at the same `MONGODB_URI` you set in Vercel):
```bash
npm run seed
```

## 5. Using the admin panel

Go to `/admin` on your deployed site, enter the admin password, and you can:
- Add, edit, and delete **products** (name, description, price in SAR, category, stock, featured flag)
- Add, edit, and delete **categories** (the 4 defaults are Bedrooms, Living Rooms, Dining Rooms, Offices —
  add more any time)

Changes save straight to MongoDB and appear on the storefront immediately.

## ⚠️ Security note on the admin password

You asked for the admin password to be `1234` — it works exactly like that out of the box
(`ADMIN_PASSWORD=1234` in `.env.example`), but **`1234` is trivially guessable and anyone who
finds `/admin` can log in and edit or delete your entire catalog.** Before this goes live with
real customers, please:

1. Set `ADMIN_PASSWORD` to something strong in Vercel's environment variables (not `1234`).
2. Set `ADMIN_JWT_SECRET` to a long random value.
3. Consider adding rate limiting or a second factor if this store will hold real transactions.

The login form and API are fully wired either way — changing the password is just changing an
environment variable, no code changes needed.

## 6. What's included vs. what you'll still need to add

**Included:**
- Full RTL Arabic storefront with the requested black/gold/beige/white palette
- Categories: Bedrooms, Living Rooms, Dining Rooms, Offices (editable/extendable from admin)
- Product cards with prices in SAR, "15+ years experience" and "5-year warranty" trust badges
- Client-side shopping cart (localStorage) that hands off to WhatsApp for checkout, with the
  order details (items, quantities, total) pre-filled in the message
- Admin panel (password-protected) for full CRUD on products and categories, including
  uploading a product photo (stored as a base64 image directly in MongoDB — see note below)
- Responsive layout (mobile, tablet, desktop)

**Not included (typically handled separately for a real store):**
- Payment processing — for SAR transactions in Saudi Arabia, common choices are
  [Moyasar](https://moyasar.com), [Tap Payments](https://www.tap.company), or HyperPay/PayTabs.
  Checkout currently hands off to WhatsApp with the order pre-filled; wiring a real payment
  provider would replace or sit alongside that flow.
- Order history / customer accounts / email notifications.
- A dedicated login for the admin account beyond the single shared password (e.g. per-staff
  logins) if more than one person will manage the catalog.

**A note on product images:** the admin panel lets you upload a photo per product, which is
stored as a base64 string directly in the `imageUrl` field on the product document in MongoDB.
This is the simplest option to get running with no extra setup (no cloud storage account
needed), but it's not ideal at scale — large or many images will bloat your MongoDB documents
and slow things down. For a catalog with more than a few dozen products, or larger photos,
consider switching to a dedicated image host (e.g. Cloudinary, Vercel Blob, or an S3 bucket)
and storing just the resulting URL in `imageUrl` instead. Keep uploaded photos under ~1MB
(resize/compress before uploading) to keep things fast in the meantime.

## Tech summary

- **Frontend:** static HTML/CSS/JS, no framework, RTL by default (`dir="rtl"` + Arabic fonts
  Amiri/Tajawal via Google Fonts)
- **Backend:** Express app in `api/index.js`, deployed as a single Vercel serverless function
- **Database:** MongoDB via Mongoose, connection cached across invocations for serverless
- **Auth:** admin login checks the password against `ADMIN_PASSWORD` and issues a short-lived
  JWT (12h) used as a Bearer token for all write operations
