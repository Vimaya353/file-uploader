require("dotenv").config();
const path = require("node:path");
const express = require("express");

const app = express();

// View engine
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "..", "views"));

// Middleware
app.use(express.static(path.join(__dirname, "..", "public")));
app.use(express.urlencoded({ extended: true })); // parses HTML form data

// Routes
app.get("/", (req, res) => {
  res.render("index", { title: "File Uploader" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));