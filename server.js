import express from "express";

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static("public"));

app.post("/api/fetch", async (req, res) => {
  try {
    const target = new URL(req.body.url);

    // Only allow public HTTP(S) URLs; block local/private network targets.
    if (!["http:", "https:"].includes(target.protocol)) {
      return res.status(400).json({ error: "Only HTTP(S) URLs are allowed." });
    }

    const host = target.hostname.toLowerCase();
    const blockedHosts = ["localhost", "127.0.0.1", "::1"];
    if (
      blockedHosts.includes(host) ||
      host.endsWith(".local") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return res.status(403).json({ error: "That host is not allowed." });
    }

    const upstream = await fetch(target, {
      headers: { "User-Agent": "SimpleAuthorizedProxy/1.0" },
      signal: AbortSignal.timeout(10000),
    });

    const contentType = upstream.headers.get("content-type") || "";
    if (!contentType.includes("text/")) {
      return res.status(415).json({ error: "Only text responses are supported." });
    }

    const body = await upstream.text();
    res.status(upstream.status).type(contentType).send(body);
  } catch {
    res.status(400).json({ error: "Could not fetch that URL." });
  }
});

app.listen(3000, () => console.log("Open http://localhost:3000"));
