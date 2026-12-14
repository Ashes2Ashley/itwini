const express = require("express");
const path = require("node:path");

const app = express();
const port = Number(process.env.PORT) || 3000;

const primarySiteDir = path.join(__dirname, "sites", "runehall.kodakgp.com");
const sitesDir = path.join(__dirname, "sites");

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use(express.static(primarySiteDir));
app.use("/sites", express.static(sitesDir));

app.use((_req, res) => {
  res.sendFile(path.join(primarySiteDir, "index.html"));
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Server listening on http://0.0.0.0:${port}`);
});
