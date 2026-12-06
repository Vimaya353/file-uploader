const bcrypt = require("bcryptjs");
const passport = require("../lib/passport");
const prisma = require("../lib/prisma");

exports.getSignUp = (req, res) => {
  res.render("sign-up", { title: "Sign up", error: null });
};

exports.postSignUp = async (req, res, next) => {
  const { username, password, confirmPassword } = req.body;

  if (!username || username.trim().length < 3) {
    return res.status(400).render("sign-up", {
      title: "Sign up",
      error: "Username must be at least 3 characters.",
    });
  }
  if (!password || password.length < 8) {
    return res.status(400).render("sign-up", {
      title: "Sign up",
      error: "Password must be at least 8 characters.",
    });
  }
  if (password !== confirmPassword) {
    return res.status(400).render("sign-up", {
      title: "Sign up",
      error: "Passwords do not match.",
    });
  }

  try {
    const hashed = await bcrypt.hash(password, 10);
    await prisma.user.create({
      data: { username: username.trim(), password: hashed },
    });
    res.redirect("/log-in");
  } catch (err) {
    // P2002 = unique constraint violation (username already taken)
    if (err.code === "P2002") {
      return res.status(400).render("sign-up", {
        title: "Sign up",
        error: "That username is already taken.",
      });
    }
    next(err);
  }
};

exports.getLogIn = (req, res) => {
  const messages = req.session.messages || [];
  req.session.messages = [];
  res.render("log-in", { title: "Log in", error: messages[0] || null });
};

exports.postLogIn = passport.authenticate("local", {
  successRedirect: "/dashboard",
  failureRedirect: "/log-in",
  failureMessage: true,
});

exports.logOut = (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    res.redirect("/");
  });
};