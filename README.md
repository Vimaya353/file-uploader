# File Uploader

A personal file storage app, a stripped-down Google Drive. Users sign up, organize files into folders, and share folders through expiring public links.

**Live demo:** <https://file-uploader-j1pv.onrender.com>
(Hosted on a free tier, so the first load may take about a minute while the server wakes up.)


## Features

- Session-based authentication with Passport.js (passwords hashed with bcrypt)
- Sessions persisted in PostgreSQL via the Prisma session store
- Folder CRUD, plus file uploads into folders
- File details page (name, size, type, upload time) and download
- Cloud storage with Cloudinary; the database stores URLs and public IDs
- Upload validation: 10 MB size limit and an allowlist of file types, with friendly errors
- Shareable folder links with a custom expiry (`12h`, `1d`, `10d`), revocable by the owner
- Ownership checks on every query, so users can only access their own data
- Responsive layout with automatic dark mode

## Tech stack

Node.js, Express, EJS, PostgreSQL (Supabase), Prisma, Passport.js, Multer, Cloudinary, deployed on Render

## Getting started

### Prerequisites

- Node.js 20+
- A PostgreSQL database
- A free [Cloudinary](https://cloudinary.com) account

### Setup

```bash
git clone https://github.com/<your-username>/file-uploader.git
cd file-uploader
npm install
cp .env.example .env     # on Windows: copy .env.example .env
```

Fill in `.env`:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | Long random string used to sign session cookies |
| `CLOUDINARY_CLOUD_NAME` | From the Cloudinary dashboard |
| `CLOUDINARY_API_KEY` | From the Cloudinary dashboard |
| `CLOUDINARY_API_SECRET` | From the Cloudinary dashboard |

Then run the migrations and start the app:

```bash
npx prisma migrate dev
npm run dev
```

Visit <http://localhost:3000>.

## Project structure

```
src/
  app.js            App setup, middleware, route registration
  routes/           URL definitions
  controllers/      Request handling and database logic
  middleware/       Auth checks and upload validation
  lib/              Prisma, Passport, and Cloudinary clients
views/              EJS templates and partials
public/             Static assets (CSS)
prisma/             Schema and migrations
```

## Deployment

- **App:** Render web service (build: `npm install`, start: `npx prisma migrate deploy && npm start`)
- **Database:** Supabase PostgreSQL (session pooler connection)
- **Files:** Cloudinary
- Configuration is supplied through environment variables (see `.env.example`)

## Security notes

- Passwords are hashed with bcrypt, never stored in plain text
- Every file and folder query is scoped to the logged-in user
- Share links use random UUIDs and are validated for expiry on every request;
  shared downloads verify the file belongs to the shared folder
- Uploads are checked for size, MIME type, and extension on the server
- Row Level Security is enabled on the database tables

## Possible improvements

- Magic-number file type detection
- CSRF protection and login rate limiting
- Nested folders
- File previews for images and PDFs

## What I learned

<Two or three sentences in your own words: sessions, relations, cloud storage, IDOR checks. Reviewers like seeing this.>
