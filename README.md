# SUBS: Subscription Manager

A web app for keeping track of every subscription you pay for, matching confusing bank statement charges, and finding cancel pages fast.

**Tech stack:** HTML, CSS and JavaScript (frontend) · Node.js + Express (backend API) · MongoDB Atlas + Mongoose (database) · Vercel (hosting)

---

## What's in this folder

```
subs-app/
├── api/index.js          The Express server and all API endpoints (CRUD)
├── models/Subscription.js The schema (data model) for a subscription
├── lib/db.js             Connects to MongoDB Atlas
├── data/services.js      Library of popular services (name, category, cancel link, logo)
├── seed.js               Adds sample data to the database
├── public/               The frontend
│   ├── index.html
│   ├── style.css
│   ├── app.js
│   └── logos/            Service logos (SVG). Add more here.
├── .env.example          Template for your database connection string
├── vercel.json           Tells Vercel to send /api requests to Express
└── package.json
```

## API endpoints

| Method | Endpoint | What it does | CRUD |
|---|---|---|---|
| GET | `/api/subscriptions` | Get all subscriptions | Read |
| GET | `/api/subscriptions/:id` | Get one subscription | Read |
| POST | `/api/subscriptions` | Add a subscription | Create |
| PUT | `/api/subscriptions/:id` | Update a subscription | Update |
| DELETE | `/api/subscriptions/:id` | Delete a subscription | Delete |
| GET | `/api/services` | List of popular services | Read |
| GET | `/api/health` | Check the server and database | |

---

## Setup, step by step

### Step 1: Install Node.js
Download the **LTS** version from https://nodejs.org and install it. To check it worked, open Terminal (Mac) or Command Prompt (Windows) and type:
```
node -v
```
You should see a version number like `v22.x.x`.

### Step 2: Create a free MongoDB Atlas database
1. Go to https://www.mongodb.com/cloud/atlas/register and sign up (Google sign-in works).
2. When it asks you to deploy a cluster, choose the **Free** option (M0). Keep the default provider and region. Click **Create Deployment**.
3. A pop-up asks you to create a **database user**. Pick a username and a password, and **write the password down**. Use only letters and numbers in the password, because symbols like `@` or `#` break the connection string. Click **Create Database User**.
4. Allow connections from anywhere (needed for Vercel later): in the left menu go to **Network Access** (under Security) → **Add IP Address** → **Allow Access from Anywhere** (`0.0.0.0/0`) → **Confirm**.
5. Get your connection string: go to **Clusters** (or Database) → click **Connect** on your cluster → **Drivers** → copy the string that looks like:
   ```
   mongodb+srv://yourname:<db_password>@cluster0.abc12.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
   ```

### Step 3: Add your connection string to the project
1. In the `subs-app` folder, make a copy of `.env.example` and name the copy `.env` exactly.
2. Open `.env` and replace the example with your string:
   - Replace `<db_password>` (including the `< >`) with your real password.
   - Add the database name `subs` right after `.mongodb.net/`, before the `?`.

   It should end up like this:
   ```
   MONGODB_URI=mongodb+srv://yourname:YourPassword123@cluster0.abc12.mongodb.net/subs?retryWrites=true&w=majority&appName=Cluster0
   PORT=3000
   ```
   `.env` is in `.gitignore`, so your password never goes to GitHub.

### Step 4: Install and run
Open a terminal **inside the `subs-app` folder** (in VS Code: Terminal → New Terminal) and run:
```
npm install
npm run seed
npm run dev
```
- `npm install` downloads Express, Mongoose and dotenv.
- `npm run seed` adds 5 sample subscriptions. You should see `Added 5 sample subscriptions.`
- `npm run dev` starts the server. You should see `SUBS is running at http://localhost:3000`

Open **http://localhost:3000** in your browser. 🎉

### Step 5: Test the API in Bruno
Make requests to `http://localhost:3000`:
- **GET** `/api/subscriptions` → returns the list
- **POST** `/api/subscriptions` with Body → JSON:
  ```json
  {
    "name": "Crave",
    "price": 22.99,
    "billingCycle": "monthly",
    "nextBillingDate": "2026-12-15",
    "category": "Streaming",
    "statementDescriptor": "BELL MEDIA CRAVE",
    "cancelUrl": "https://www.crave.ca/en/account",
    "logo": "crave"
  }
  ```
- **PUT** `/api/subscriptions/PASTE_AN_ID_HERE` with a JSON body of the fields to change, e.g. `{ "price": 24.99 }`
- **DELETE** `/api/subscriptions/PASTE_AN_ID_HERE`

Copy an `_id` from the GET response to use in PUT and DELETE. Try sending a POST without a name. You'll get a `400` error with a clear message, which shows the schema validation working.

You can also see the saved data in Atlas: **Clusters → Browse Collections → subs → subscriptions** (or use MongoDB Compass).

### Step 6: Put it on GitHub
1. Create a new repository on GitHub (e.g. `subs-app`).
2. Upload everything **except** `node_modules` and `.env` (GitHub Desktop or VS Code's Source Control will skip them because of `.gitignore`).

### Step 7: Deploy to Vercel
1. Go to https://vercel.com, sign in with GitHub, click **Add New → Project**, and import your `subs-app` repo.
2. Before clicking Deploy, open **Environment Variables** and add:
   - Name: `MONGODB_URI`
   - Value: the same connection string from your `.env`
3. Click **Deploy**. When it's done, open your `.vercel.app` link.
4. Check `https://your-app.vercel.app/api/health`. It should say `"database":"connected"` after the first request.

---

## Logos
Logos live in `public/logos/` and are named after the `logo` value in `data/services.js` (e.g. `netflix.svg`).
The app tries `logos/<name>.svg`, then `logos/<name>.png`, and if neither exists it shows the first letter as a placeholder.

Services that currently use the letter placeholder: Crave, Disney+, Prime Video, Xbox Game Pass, Adobe Creative Cloud, Microsoft 365, Google One.
To add one, save the logo as e.g. `public/logos/crave.png` and it appears automatically. For custom services, the file name is the service name in lowercase with no spaces or symbols (and `+` becomes `plus`), e.g. "Disney+" → `disneyplus.png`, "Planet Fitness" → `planetfitness.png`.

Brand icons are from [Simple Icons](https://simpleicons.org) (CC0). The logos are trademarks of their owners and are used only to identify each service. UI icons are from [Tabler Icons](https://tabler.io/icons) (MIT).

## Troubleshooting
- **"Could not connect to the database"**: check `MONGODB_URI` in `.env` (password correct, no `< >` left, `0.0.0.0/0` added in Network Access).
- **`npm` not found**: Node.js isn't installed, or close and reopen your terminal.
- **Port already in use**: change `PORT=3000` to `PORT=3001` in `.env`.
- **404 errors for logos in the browser console**: normal. That's the app checking for a logo file before showing the letter placeholder.
