const sendForm = document.querySelector("#sendForm");
const verifyForm = document.querySelector("#verifyForm");
const mobileInput = document.querySelector("#mobile");
const otpInput = document.querySelector("#otp");
const statusBox = document.querySelector("#status");
const sendButton = document.querySelector("#sendButton");
const verifyButton = document.querySelector("#verifyButton");
let verifiedMobile = "";

function showStatus(message, type = "") {
  statusBox.textContent = message;
  statusBox.className = `status ${type}`;
}
async function postJSON(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok || !data.ok) throw new Error(data.message || "Request failed");
  return data;
}

sendForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const mobile = mobileInput.value.replace(/\D/g, "");
  if (!/^[6-9]\d{9}$/.test(mobile)) return showStatus("Valid 10-digit Indian mobile number enter karein.", "error");
  sendButton.disabled = true;
  showStatus("OTP bheja ja raha hai...");
  try {
    const data = await postJSON("/api/send-otp", { mobile });
    verifiedMobile = mobile;
    sendForm.classList.add("hidden");
    verifyForm.classList.remove("hidden");
    otpInput.focus();
    showStatus(data.message, "success");
  } catch (error) {
    showStatus(error.message, "error");
  } finally {
    sendButton.disabled = false;
  }
});

verifyForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const otp = otpInput.value.replace(/\D/g, "");
  if (!/^\d{6}$/.test(otp)) return showStatus("6-digit OTP enter karein.", "error");
  verifyButton.disabled = true;
  showStatus("OTP verify ho raha hai...");
  try {
    const data = await postJSON("/api/verify-otp", { mobile: verifiedMobile, otp });
    showStatus(data.message, "success");
    verifyForm.classList.add("hidden");
  } catch (error) {
    showStatus(error.message, "error");
  } finally {
    verifyButton.disabled = false;
  }
});

document.querySelector("#changeNumber").addEventListener("click", () => {
  verifyForm.classList.add("hidden");
  sendForm.classList.remove("hidden");
  otpInput.value = "";
  showStatus("");
});
otpInput.addEventListener("input", () => { otpInput.value = otpInput.value.replace(/\D/g, "").slice(0, 6); });
mobileInput.addEventListener("input", () => { mobileInput.value = mobileInput.value.replace(/\D/g, "").slice(0, 10); });