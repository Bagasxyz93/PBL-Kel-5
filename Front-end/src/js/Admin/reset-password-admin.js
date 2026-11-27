import { API_BASE_URL } from "../api-config.js";

const MIN_PASSWORD_LENGTH = 8;

function getAuthHeaders() {
    const token = sessionStorage.getItem("authToken");

    if (!token) {
        throw new Error("Token login tidak ditemukan. Silakan login kembali.");
    }

    return {
        Authorization: `Bearer ${token}`,
    };
}

export async function resetAdminUserPassword(userId, passwordBaru) {
    const response = await fetch(`${API_BASE_URL}/api/admin/reset_password_user.php`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
        },
        credentials: "include",
        body: JSON.stringify({
            user_id: Number(userId),
            password_baru: passwordBaru,
        }),
    });

    const result = await response.json();
    if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mereset password.");
    }

    return result;
}

export function showAdminToast(message, type = "success") {
    let container = document.getElementById("siin-toast-container");
    if (!container) {
        container = document.createElement("div");
        container.id = "siin-toast-container";
        container.className = "fixed top-5 right-5 z-[9999] flex flex-col gap-2.5 pointer-events-none max-w-sm w-full px-4 sm:px-0";
        document.body.appendChild(container);
    }

    const isSuccess = type === "success";
    const toast = document.createElement("div");
    toast.className = `pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-xs font-semibold shadow-xl backdrop-blur-sm transition-all duration-300 translate-y-0 opacity-100 ${
        isSuccess
            ? "border-emerald-200 bg-white/95 text-emerald-800 shadow-emerald-900/10"
            : "border-rose-200 bg-white/95 text-rose-800 shadow-rose-900/10"
    }`;

    toast.innerHTML = `
        <span class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
            isSuccess ? "bg-emerald-100 text-emerald-600" : "bg-rose-100 text-rose-600"
        }">
            ${
                isSuccess
                    ? `<svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>`
                    : `<svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>`
            }
        </span>
        <p class="flex-1 leading-relaxed text-slate-700">${message}</p>
        <button type="button" aria-label="Tutup notifikasi" class="text-slate-400 hover:text-slate-600 transition">
            <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
    `;

    const closeBtn = toast.querySelector("button");
    const removeToast = () => {
        toast.classList.add("opacity-0", "-translate-y-2");
        setTimeout(() => toast.remove(), 250);
    };

    closeBtn.addEventListener("click", removeToast);
    container.appendChild(toast);

    setTimeout(removeToast, 3600);
}

export function openResetPasswordModal({ userId, userName = "pengguna ini", roleLabel = "Pengguna" }) {
    return new Promise((resolve) => {
        document.getElementById("siin-reset-pw-modal")?.remove();

        const modal = document.createElement("div");
        modal.id = "siin-reset-pw-modal";
        modal.className = "fixed inset-0 z-[9990] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]";

        modal.innerHTML = `
            <div class="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
                <div class="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
                    <div class="flex items-center gap-3">
                        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                            <svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"/>
                            </svg>
                        </div>
                        <div>
                            <h3 class="text-sm font-extrabold text-slate-900">Reset Password ${roleLabel}</h3>
                            <p class="text-[11px] text-slate-500 mt-0.5">
                                Akun: <span class="font-bold text-slate-700">${userName}</span>
                            </p>
                        </div>
                    </div>
                    <button id="closeResetModalBtn" type="button" class="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition">
                        <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                    </button>
                </div>

                <form id="resetPasswordModalForm" class="mt-4 space-y-4">
                    <div>
                        <label for="newPasswordInput" class="block text-xs font-bold text-slate-700 mb-1.5">
                            Password Baru <span class="text-rose-500">*</span>
                        </label>
                        <div class="relative flex items-center">
                            <input
                                id="newPasswordInput"
                                type="password"
                                autocomplete="new-password"
                                placeholder="Minimal ${MIN_PASSWORD_LENGTH} karakter"
                                class="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pl-3.5 pr-10 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15 transition"
                            >
                            <button id="toggleNewPwBtn" type="button" aria-label="Tampilkan password" class="absolute right-3 text-slate-400 hover:text-indigo-600 transition">
                                <svg id="toggleNewPwIcon" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                                    <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z"/>
                                    <circle cx="12" cy="12" r="2.5"/>
                                </svg>
                            </button>
                        </div>
                        <p id="resetPwError" class="mt-1.5 hidden text-[11px] font-semibold text-rose-600"></p>
                    </div>

                    <div class="flex items-center justify-end gap-2.5 pt-2">
                        <button id="cancelResetModalBtn" type="button" class="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition">
                            Batal
                        </button>
                        <button id="submitResetModalBtn" type="submit" class="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition">
                            Simpan Password
                        </button>
                    </div>
                </form>
            </div>
        `;

        document.body.appendChild(modal);

        const form = modal.querySelector("#resetPasswordModalForm");
        const input = modal.querySelector("#newPasswordInput");
        const errorEl = modal.querySelector("#resetPwError");
        const toggleBtn = modal.querySelector("#toggleNewPwBtn");
        const toggleIcon = modal.querySelector("#toggleNewPwIcon");
        const submitBtn = modal.querySelector("#submitResetModalBtn");

        const cleanup = (value = null) => {
            document.removeEventListener("keydown", onKeyDown);
            modal.remove();
            resolve(value);
        };

        const onKeyDown = (e) => {
            if (e.key === "Escape") cleanup(null);
        };

        document.addEventListener("keydown", onKeyDown);
        modal.addEventListener("click", (e) => {
            if (e.target === modal) cleanup(null);
        });
        modal.querySelector("#closeResetModalBtn").addEventListener("click", () => cleanup(null));
        modal.querySelector("#cancelResetModalBtn").addEventListener("click", () => cleanup(null));

        toggleBtn.addEventListener("click", () => {
            const show = input.type === "password";
            input.type = show ? "text" : "password";
            toggleIcon.innerHTML = show
                ? `<path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 6 10 6a15 15 0 0 1-3.2 4.1"/><path d="M6.2 6.2C3.5 8 2 11 2 11s3.6 7 10 7a10 10 0 0 0 4-.8"/>`
                : `<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>`;
        });

        input.addEventListener("input", () => {
            errorEl.classList.add("hidden");
            errorEl.textContent = "";
        });

        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const passwordBaru = input.value;

            if (passwordBaru.trim().length < MIN_PASSWORD_LENGTH) {
                errorEl.textContent = `Password baru minimal ${MIN_PASSWORD_LENGTH} karakter.`;
                errorEl.classList.remove("hidden");
                input.focus();
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = "Menyimpan...";

            try {
                const result = await resetAdminUserPassword(userId, passwordBaru);
                const suksesMsg = result.message || `Password ${userName} berhasil direset.`;
                showAdminToast(suksesMsg, "success");
                cleanup(result);
            } catch (err) {
                errorEl.textContent = err.message || "Terjadi kesalahan saat mereset password.";
                errorEl.classList.remove("hidden");
                showAdminToast(err.message || "Gagal mereset password.", "error");
                submitBtn.disabled = false;
                submitBtn.textContent = "Simpan Password";
            }
        });

        setTimeout(() => input.focus(), 30);
    });
}