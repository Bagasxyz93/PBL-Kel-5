import { API_BASE_URL } from "./api-config.js";

const loginForm = document.getElementById("loginForm");
const identityInput = document.getElementById("identity");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const eyeIcon = document.getElementById("eyeIcon");
const formMessage = document.getElementById("formMessage");
const forgotPassword = document.getElementById("forgotPassword");

const forgotPasswordModal = document.getElementById("forgotPasswordModal");
const closeForgotModal = document.getElementById("closeForgotModal");
const okForgotModal = document.getElementById("okForgotModal");
const copyForgotIdentity = document.getElementById("copyForgotIdentity");
const forgotIdentityPreview = document.getElementById("forgotIdentityPreview");
const forgotIdentityText = document.getElementById("forgotIdentityText");

// Hubungkan form login ke backend PHP
loginForm.action = `${API_BASE_URL}/auth/login_process.php`;
loginForm.method = "POST";

identityInput.name = "username";
passwordInput.name = "password";

// Tujuan halaman berdasarkan role pengguna.
const rolePages = {
    admin: "/pages/Admin/Dashboard.html",
    mentor: "/pages/Mentor/Dashboard.html",
    peserta: "/pages/Siswa/Dashboard.html",
};

// Menampilkan pesan pada form
function showMessage(message, type = "error") {
    const styles = {
        error: [
            "border-red-200",
            "bg-red-50",
            "text-red-700",
        ],
        info: [
            "border-blue-200",
            "bg-blue-50",
            "text-blue-700",
        ],
    };

    formMessage.classList.remove(
        "hidden",
        "border-red-200",
        "bg-red-50",
        "text-red-700",
        "border-blue-200",
        "bg-blue-50",
        "text-blue-700"
    );

    formMessage.classList.add(...styles[type]);
    formMessage.textContent = message;
}

// Menyembunyikan pesan
function hideMessage() {
    formMessage.classList.add("hidden");
}

// Fitur tampil/sembunyikan password
togglePassword.addEventListener("click", () => {
    const show = passwordInput.type === "password";

    passwordInput.type = show ? "text" : "password";

    togglePassword.setAttribute(
        "aria-label",
        show ? "Sembunyikan password" : "Tampilkan password"
    );

    togglePassword.setAttribute("aria-pressed", String(show));

    eyeIcon.innerHTML = show
        ? `
            <path d="M3 3l18 18"/>
            <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/>
            <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 6 10 6a15 15 0 0 1-3.2 4.1"/>
            <path d="M6.2 6.2C3.5 8 2 11 2 11s3.6 7 10 7a10 10 0 0 0 4-.8"/>
        `
        : `
            <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z"/>
            <circle cx="12" cy="12" r="2.5"/>
        `;
});

// Buka & tutup modal Lupa Password
function openForgotModal() {
    if (!forgotPasswordModal) return;
    hideMessage();

    const currentIdentity = identityInput.value.trim();
    if (currentIdentity) {
        forgotIdentityText.textContent = currentIdentity;
        forgotIdentityPreview.classList.remove("hidden");
        copyForgotIdentity.classList.remove("hidden");
    } else {
        forgotIdentityText.textContent = "";
        forgotIdentityPreview.classList.add("hidden");
        copyForgotIdentity.classList.add("hidden");
    }

    forgotPasswordModal.classList.remove("hidden");
    forgotPasswordModal.classList.add("flex");
}

function closeForgotPasswordModal() {
    if (!forgotPasswordModal) return;
    forgotPasswordModal.classList.add("hidden");
    forgotPasswordModal.classList.remove("flex");
}

forgotPassword?.addEventListener("click", (e) => {
    e.preventDefault();
    openForgotModal();
});

closeForgotModal?.addEventListener("click", closeForgotPasswordModal);
okForgotModal?.addEventListener("click", closeForgotPasswordModal);

forgotPasswordModal?.addEventListener("click", (e) => {
    if (e.target === forgotPasswordModal) {
        closeForgotPasswordModal();
    }
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && forgotPasswordModal && !forgotPasswordModal.classList.contains("hidden")) {
        closeForgotPasswordModal();
    }
});

copyForgotIdentity?.addEventListener("click", async () => {
    const val = identityInput.value.trim();
    if (!val) return;

    try {
        await navigator.clipboard.writeText(val);
        showMessage("Identitas disalin. Sampaikan ke Admin untuk mereset password akunmu.", "info");
    } catch {
        showMessage(`Sampaikan identitas ini ke Admin untuk reset password: ${val}`, "info");
    } finally {
        closeForgotPasswordModal();
    }
});

// Menampilkan pesan kesalahan login dari backend
const params = new URLSearchParams(window.location.search);
const error = params.get("error");

if (error === "invalid") {
    showMessage("Username atau password tidak sesuai.");
} else if (error === "empty") {
    showMessage("Username dan password wajib diisi.");
}

// Membersihkan parameter error dari URL
if (error) {
    window.history.replaceState({}, document.title, window.location.pathname);
}