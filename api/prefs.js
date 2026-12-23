import { put, get } from "@vercel/blob";
import { withAuth } from "../server/auth.js";

const PREFS_PATH = "newsdesk-prefs.json";

export async function handler(req, res) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.json({ status: "ok", data: null });
  }

  if (req.method === "GET") {
    try {
      const result = await get(PREFS_PATH, { access: "private" });
      if (!result) return res.json({ status: "ok", data: null });
      const data = await new Response(result.stream).json();
      return res.json({ status: "ok", data });
    } catch (err) {
      // Must not look like "nothing saved yet": clients respond to that by
      // uploading their own list over the stored one.
      return res.status(500).json({ status: "error", message: err.message });
    }
  }

  if (req.method === "POST") {
    try {
      const body = typeof req.body === "string" ? req.body : JSON.stringify(req.body);
      await put(PREFS_PATH, body, {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        allowOverwrite: true,
      });
      return res.json({ status: "ok" });
    } catch (err) {
      return res.json({ status: "error", message: err.message });
    }
  }

  res.status(405).end();
}

export default withAuth(handler);
