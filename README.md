# 6-Digit OTP Verification Website

A simple responsive website using the MSG91 SendOTP and Verify OTP APIs. The browser never receives the MSG91 authkey; API calls happen on the Node.js server.

## Requirements
- Node.js 18+
- MSG91 account, Authkey and OTP Template ID
- For India SMS delivery: approved DLT entity/header/content template as applicable, mapped in MSG91

## Setup
1. Extract this folder.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Put your MSG91 Authkey and OTP Template ID in `.env`.
5. Run `npm start`.
6. Open `http://localhost:3000`.

## Configuration
The server requests a 6-digit OTP with a 2-minute expiry:
- Send: `POST https://control.msg91.com/api/v5/otp?template_id=...&mobile=...&otp_length=6&otp_expiry=2`
- Verify: `GET https://control.msg91.com/api/v5/otp/verify?otp=...&mobile=...`

The MSG91 OTP template must contain `##OTP##`. Mobile numbers are accepted as 10-digit Indian numbers; the server sends them in `91XXXXXXXXXX` format.

## Before production
- Deploy behind HTTPS.
- Keep `.env` private; never commit it or expose Authkey in frontend code.
- Add a persistent per-number/IP rate limit, monitoring, abuse controls and privacy notice.
- Configure your DLT registration, sender header and approved template in MSG91.
- Test with your own consented phone number and MSG91 account.
