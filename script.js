const form = document.getElementById("registerForm");
const msg = document.getElementById("formMsg");

if (form) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    msg.textContent = "Бүртгэлийн хүсэлт амжилттай бүртгэгдлээ! Бид 24 цагийн дотор холбогдоно.";
    form.reset();
  });
}
