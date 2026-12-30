import express from "express";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();
const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public")));

const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { ok: false, message: "Bahut zyada requests. 10 minute baad try karein." }
});

function normalizeIndianMobile(value) {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (/^91\d{10}$/.test(digits)) return digits;
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  return null;
}

app.post("/api/send-otp", otpLimiter, async (req, res) => {
  const mobile = normalizeIndianMobile(req.body.mobile);
  if (!mobile) return res.status(400).json({ ok: false, message: "Sahi 10-digit Indian mobile number enter karein." });

  const { MSG91_AUTHKEY, MSG91_TEMPLATE_ID } = process.env;
  if (!MSG91_AUTHKEY || !MSG91_TEMPLATE_ID) {
    return res.status(503).json({ ok: false, message: "Server par MSG91 credentials configure nahi hain." });
  }

  try {
    const url = new URL("https://control.msg91.com/api/v5/otp");
    url.searchParams.set("template_id", MSG91_TEMPLATE_ID);
    url.searchParams.set("mobile", mobile);
    url.searchParams.set("otp_length", "6");
    url.searchParams.set("otp_expiry", "2");

    const upstream = await fetch(url, {
      method: "POST",
      headers: { authkey: MSG91_AUTHKEY, "content-type": "application/json" },
      body: JSON.stringify({})
    });
    const data = await upstream.json();
    if (!upstream.ok || data.type !== "success") {
      console.error("MSG91 send error:", data);
      return res.status(502).json({ ok: false, message: "OTP SMS send nahi hua. MSG91 settings check karein." });
    }
    return res.json({ ok: true, message: "OTP SMS bhej diya gaya hai." });
  } catch (error) {
    console.error("Send OTP failed:", error);
    return res.status(502).json({ ok: false, message: "SMS service abhi available nahi hai." });
  }
});

app.post("/api/verify-otp", otpLimiter, async (req, res) => {
  const mobile = normalizeIndianMobile(req.body.mobile);
  const otp = String(req.body.otp ?? "");
  if (!mobile || !/^\d{6}$/.test(otp)) {
    return res.status(400).json({ ok: false, message: "Mobile number aur 6-digit OTP sahi enter karein." });
  }
  const { MSG91_AUTHKEY } = process.env;
  if (!MSG91_AUTHKEY) return res.status(503).json({ ok: false, message: "Server par MSG91 authkey configure nahi hai." });

  try {
    const url = new URL("https://control.msg91.com/api/v5/otp/verify");
    url.searchParams.set("mobile", mobile);
    url.searchParams.set("otp", otp);
    const upstream = await fetch(url, { headers: { authkey: MSG91_AUTHKEY } });
    const data = await upstream.json();
    if (!upstream.ok || data.type !== "success") {
      return res.status(400).json({ ok: false, message: data.message || "OTP galat ya expire ho gaya hai." });
    }
    return res.json({ ok: true, message: "Mobile number successfully verify ho gaya!" });
  } catch (error) {
    console.error("Verify OTP failed:", error);
    return res.status(502).json({ ok: false, message: "OTP verify nahi ho paya. Dobara try karein." });
  }
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`OTP website running at http://localhost:${port}`));
