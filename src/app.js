require("dotenv").config();
const path = require("node:path");
const express = require("express");
const session = require("express-session");
const { PrismaSessionStore } = require("@quixo3/prisma-session-store");
const prisma = require("./lib/prisma");
const passport = require("./lib/passport");
const { ensureAuth } = require("./middleware/auth");
const authRoutes = require("./routes/auth");
const fileRoutes = require("./routes/files");
const folderRoutes = require("./routes/folders");
const shareRoutes = require("./routes/share");

const app = express();

app.set("trust proxy", 1);

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "..", "views"));

app.use(express.static(path.join(__dirname, "..", "public")));
app.use(express.urlencoded({ extended: true }));

// Helper available in every EJS view
app.locals.formatSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

// 1. Sessions (must come before passport)
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
  maxAge: 7 * 24 * 60 * 60 * 1000,
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production", // HTTPS only in production
}, // 7 days
    store: new PrismaSessionStore(prisma, {
      checkPeriod: 2 * 60 * 1000, // clean expired sessions every 2 min
      dbRecordIdIsSessionId: true,
      dbRecordIdFunction: undefined,
    }),
  })
);

// 2. Passport (must come after session)
app.use(passport.initialize());
app.use(passport.session());

// 3. Make the logged-in user available in every EJS view
app.use((req, res, next) => {
  res.locals.currentUser = req.user;
  res.locals.uploadError = req.session.uploadError || null;
  delete req.session.uploadError; // show it only once
  next();
});

// 4. Routes
app.get("/", (req, res) => {
  res.render("index", { title: "File Uploader" });
});


app.use("/", authRoutes);
app.use("/", fileRoutes);
app.use("/folders", folderRoutes);
app.use("/share", shareRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`Server running on http://localhost:${PORT}`)
);