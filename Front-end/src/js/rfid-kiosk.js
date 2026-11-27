import { API_BASE_URL } from "./api-config.js";

const RFID_SCAN_ENDPOINT = `${API_BASE_URL}/api/absensi/api_absensi_rfid.php`;
const STORAGE_KEY = "siin_rfid_kiosk_history_v1";
const SCAN_DEBOUNCE_MS = 140;

const els = {
    clock: document.getElementById("kioskClock"),
    date: document.getElementById("kioskDate"),
    alertBanner: document.getElementById("scanAlertBanner"),
    alertBadge: document.getElementById("scanAlertBadge"),
    alertMessage: document.getElementById("scanAlertMessage"),
    closeAlertBannerBtn: document.getElementById("closeAlertBannerBtn"),
    toastContainer: document.getElementById("kioskToastContainer"),
    title: document.getElementById("scanStatusTitle"),
    desc: document.getElementById("scanStatusDesc"),
    nama: document.getElementById("scanNama"),
    kelas: document.getElementById("scanKelas"),
    jenis: document.getElementById("scanJenis"),
    statusBadge: document.getElementById("scanStatusBadge"),
    indicator: document.getElementById("readerIndicator"),
    input: document.getElementById("rfidInput"),
    btnFullscreen: document.getElementById("btnFullscreen"),
    btnRefresh: document.getElementById("btnRefresh"),
    statTotal: document.getElementById("statTotal"),
    statSukses: document.getElementById("statSukses"),
    statUpdate: document.getElementById("statUpdate"),
    historyTableBody: document.getElementById("historyTableBody"),
    emptyHistoryRow: document.getElementById("emptyHistoryRow"),
};

let activeDateIso = "";
let totalCount = 0;
let suksesCount = 0;
let successRows = [];
let isProcessing = false;
let resetTimer = null;
let autoScanTimer = null;

function formatTimeDots(dateObj) {
    const hh = String(dateObj.getHours()).padStart(2, "0");
    const mm = String(dateObj.getMinutes()).padStart(2, "0");
    const ss = String(dateObj.getSeconds()).padStart(2, "0");
    return `${hh}.${mm}.${ss}`;
}

function formatDateIsoLocal(dateObj) {
    const yyyy = dateObj.getFullYear();
    const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
    const dd = String(dateObj.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
}

function extractClockOnly(value) {
    if (!value || typeof value !== "string") return "-";
    const match = value.match(/(\d{2}:\d{2}:\d{2})/);
    return match ? match[1] : value;
}

function persistTodayState() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
                date: activeDateIso,
                totalCount,
                suksesCount,
                rows: successRows,
            })
        );
    } catch {
        // Abaikan jika storage penuh atau diblokir browser
    }
}

function renderHistoryTable() {
    if (!els.historyTableBody) return;

    els.historyTableBody.querySelectorAll("tr[data-kiosk-row='1']").forEach((tr) => tr.remove());

    if (!successRows.length) {
        els.emptyHistoryRow?.classList.remove("hidden");
        return;
    }

    els.emptyHistoryRow?.classList.add("hidden");

    successRows.forEach(({ nama, tanggal, jamMasuk, jamKeluar }) => {
        const tr = document.createElement("tr");
        tr.dataset.kioskRow = "1";
        tr.className = "bg-white hover:bg-slate-50/80 transition";
        tr.innerHTML = `
            <td class="py-3 px-4 font-bold text-slate-800">${nama || "-"}</td>
            <td class="py-3 px-4 font-mono text-slate-600">${tanggal || "-"}</td>
            <td class="py-3 px-4 font-mono ${jamMasuk && jamMasuk !== "-" ? "text-emerald-700 font-semibold" : "text-slate-400"}">${jamMasuk || "-"}</td>
            <td class="py-3 px-4 font-mono ${jamKeluar && jamKeluar !== "-" ? "text-blue-700 font-semibold" : "text-slate-400"}">${jamKeluar || "-"}</td>
        `;
        els.historyTableBody.appendChild(tr);
    });
}

function syncCounters() {
    if (els.statTotal) els.statTotal.textContent = String(totalCount);
    if (els.statSukses) els.statSukses.textContent = String(suksesCount);
}

function resetDailyTable(todayIso) {
    activeDateIso = todayIso;
    totalCount = 0;
    suksesCount = 0;
    successRows = [];
    syncCounters();
    renderHistoryTable();
    persistTodayState();
}

function loadDailyState(todayIso) {
    activeDateIso = todayIso;
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            resetDailyTable(todayIso);
            return;
        }

        const saved = JSON.parse(raw);
        if (!saved || saved.date !== todayIso) {
            resetDailyTable(todayIso);
            return;
        }

        const rows = Array.isArray(saved.rows) ? saved.rows : [];
        successRows = rows;
        suksesCount = rows.length;
        totalCount = rows.length;
        syncCounters();
        renderHistoryTable();
    } catch {
        resetDailyTable(todayIso);
    }
}

function checkDayRollover() {
    const todayIso = formatDateIsoLocal(new Date());
    if (activeDateIso && activeDateIso !== todayIso) {
        resetDailyTable(todayIso);
    }
}

function showScanNotification(message, type = "info") {
    if (els.alertBanner && els.alertBadge && els.alertMessage) {
        els.alertBanner.className =
            "rounded-2xl border px-4 py-3 text-xs sm:text-sm font-semibold shadow-md flex items-center justify-between gap-3";

        if (type === "success") {
            els.alertBanner.classList.add("border-emerald-200", "bg-emerald-50", "text-emerald-900");
            els.alertBadge.className = "rounded-lg bg-emerald-600 text-white px-2.5 py-0.5 text-[11px] font-extrabold uppercase";
            els.alertBadge.textContent = "BERHASIL";
        } else if (type === "error") {
            els.alertBanner.classList.add("border-rose-200", "bg-rose-50", "text-rose-900");
            els.alertBadge.className = "rounded-lg bg-rose-600 text-white px-2.5 py-0.5 text-[11px] font-extrabold uppercase";
            els.alertBadge.textContent = "GAGAL";
        } else {
            els.alertBanner.classList.add("border-sky-200", "bg-sky-50", "text-sky-900");
            els.alertBadge.className = "rounded-lg bg-sky-600 text-white px-2.5 py-0.5 text-[11px] font-extrabold uppercase";
            els.alertBadge.textContent = "INFO";
        }

        els.alertMessage.textContent = message;
        els.alertBanner.classList.remove("hidden");
    }

    if (els.toastContainer) {
        const toast = document.createElement("div");
        const isError = type === "error";
        const isSuccess = type === "success";

        toast.className = `pointer-events-auto rounded-xl border px-4 py-3 text-xs font-bold shadow-xl transition-all duration-300 ${
            isSuccess
                ? "border-emerald-200 bg-white text-emerald-800"
                : isError
                ? "border-rose-200 bg-white text-rose-800"
                : "border-sky-200 bg-white text-sky-800"
        }`;
        toast.textContent = message;

        els.toastContainer.appendChild(toast);
        setTimeout(() => {
            toast.classList.add("opacity-0", "-translate-y-2");
            setTimeout(() => toast.remove(), 250);
        }, 3600);
    }
}

function updateClockAndDate() {
    const now = new Date();
    checkDayRollover();

    if (els.clock) els.clock.textContent = formatTimeDots(now);
    if (els.date) {
        els.date.textContent = now.toLocaleDateString("id-ID", {
            weekday: "long",
            day: "2-digit",
            month: "long",
            year: "numeric",
        });
    }
    if (els.statUpdate && els.statUpdate.textContent === "-") {
        els.statUpdate.textContent = formatTimeDots(now);
    }
}

function focusRfidInput() {
    if (els.input && document.activeElement !== els.input) {
        els.input.focus();
    }
}

function setIndicator(text, tone = "ready") {
    if (!els.indicator) return;
    els.indicator.className = "w-full rounded-xl border py-2.5 px-4 text-center text-xs font-bold transition";

    if (tone === "busy") {
        els.indicator.classList.add("border-amber-200", "bg-amber-50", "text-amber-700");
    } else if (tone === "error") {
        els.indicator.classList.add("border-rose-200", "bg-rose-50", "text-rose-700");
    } else {
        els.indicator.classList.add("border-sky-200", "bg-sky-50/80", "text-sky-700");
    }
    els.indicator.textContent = text;
}

function scheduleStandbyReset() {
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
        if (isProcessing) return;
        els.title.textContent = "MENUNGGU SCAN";
        els.desc.textContent = "Tempel kartu RFID pada reader";
        els.nama.textContent = "-";
        els.kelas.textContent = "-";
        els.jenis.textContent = "-";
        els.statusBadge.textContent = "-";
        setIndicator("Siap Scan", "ready");
        focusRfidInput();
    }, 4500);
}

function upsertSuccessHistoryRow({ nama, tanggal, jamMasuk, jamKeluar }) {
    const existingIndex = successRows.findIndex(
        (row) => row.nama === nama && row.tanggal === tanggal
    );

    if (existingIndex !== -1) {
        const current = successRows[existingIndex];
        successRows[existingIndex] = {
            nama,
            tanggal,
            jamMasuk: jamMasuk && jamMasuk !== "-" ? jamMasuk : current.jamMasuk,
            jamKeluar: jamKeluar && jamKeluar !== "-" ? jamKeluar : current.jamKeluar,
        };
    } else {
        successRows.unshift({
            nama: nama || "-",
            tanggal: tanggal || "-",
            jamMasuk: jamMasuk || "-",
            jamKeluar: jamKeluar || "-",
        });
    }

    renderHistoryTable();
    persistTodayState();
}

function triggerAutoScan() {
    clearTimeout(autoScanTimer);
    if (!els.input || isProcessing) return;
    const currentVal = els.input.value.trim();
    if (currentVal.length > 0) {
        handleScan(currentVal);
    }
}

async function handleScan(uidRaw) {
    clearTimeout(autoScanTimer);
    const uid = uidRaw.trim();
    if (!uid || isProcessing) return;

    const now = new Date();
    const todayIso = formatDateIsoLocal(now);
    if (activeDateIso !== todayIso) {
        resetDailyTable(todayIso);
    }

    isProcessing = true;
    els.input.value = "";
    setIndicator("Memproses Kartu...", "busy");

    const nowStr = formatTimeDots(now);

    try {
        const res = await fetch(RFID_SCAN_ENDPOINT, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                id_rfid: uid,
                uid_rfid: uid,
                rfid: uid,
            }),
        });

        const result = await res.json().catch(() => ({}));
        els.statUpdate.textContent = nowStr;

        if (res.ok && result.success !== false) {
            const payload = result.data || result;
            const nama = payload.nama || payload.nama_lengkap || "-";
            const kelas = payload.kelas || payload.nama_program || payload.program || "-";
            const jenis = payload.jenis_scan || payload.jenis_absen || payload.jenis || "Masuk";
            const status = payload.status || "Hadir";
            const tanggal = payload.tanggal || todayIso;

            const hasilPertama = Array.isArray(payload.hasil_absensi) && payload.hasil_absensi.length > 0
                ? payload.hasil_absensi[0]
                : {};

            const jamMasuk = extractClockOnly(
                payload.waktu_masuk || payload.jam_masuk || hasilPertama.waktu_masuk
            );
            const jamKeluar = extractClockOnly(
                payload.waktu_keluar || payload.jam_keluar || hasilPertama.waktu_keluar
            );

            upsertSuccessHistoryRow({
                nama,
                tanggal,
                jamMasuk,
                jamKeluar,
            });

            suksesCount = successRows.length;
            totalCount = successRows.length;
            syncCounters();
            persistTodayState();

            const suksesPesan = result.message || "Absensi kartu RFID berhasil dicatat.";
            els.title.textContent = "SCAN BERHASIL";
            els.desc.textContent = suksesPesan;
            els.nama.textContent = nama;
            els.kelas.textContent = kelas;
            els.jenis.textContent = jenis;
            els.statusBadge.textContent = status;
            setIndicator("Siap Scan", "ready");
            showScanNotification(suksesPesan, "success");
        } else {
            const pesanGagal = result.message || "Kartu RFID tidak terdaftar atau gagal diproses.";
            const statusGagal = result.status || `Gagal (${res.status})`;

            els.title.textContent = "SCAN GAGAL";
            els.desc.textContent = pesanGagal;
            els.nama.textContent = "-";
            els.kelas.textContent = "-";
            els.jenis.textContent = "-";
            els.statusBadge.textContent = statusGagal;
            setIndicator("Coba Tempel Lagi", "error");
            showScanNotification(pesanGagal, "error");
        }
    } catch (error) {
        const pesanError = error?.message || "Tidak dapat terhubung ke server presensi RFID.";
        els.statUpdate.textContent = nowStr;
        els.title.textContent = "KONEKSI GAGAL";
        els.desc.textContent = pesanError;
        els.nama.textContent = "-";
        els.kelas.textContent = "-";
        els.jenis.textContent = "-";
        els.statusBadge.textContent = "Error";
        setIndicator("Periksa Koneksi", "error");
        showScanNotification(pesanError, "error");
    } finally {
        isProcessing = false;
        scheduleStandbyReset();
        focusRfidInput();
    }
}

els.closeAlertBannerBtn?.addEventListener("click", () => {
    els.alertBanner?.classList.add("hidden");
    focusRfidInput();
});

els.input?.addEventListener("input", () => {
    clearTimeout(autoScanTimer);
    if (isProcessing) return;
    if (els.input.value.trim().length > 0) {
        autoScanTimer = setTimeout(triggerAutoScan, SCAN_DEBOUNCE_MS);
    }
});

els.input?.addEventListener("paste", () => {
    clearTimeout(autoScanTimer);
    if (isProcessing) return;
    autoScanTimer = setTimeout(triggerAutoScan, 40);
});

els.input?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        triggerAutoScan();
    }
});

els.btnFullscreen?.addEventListener("click", async () => {
    try {
        if (!document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
        } else {
            await document.exitFullscreen();
        }
    } catch {
        // Abaikan jika browser memblokir fullscreen
    }
    focusRfidInput();
});

els.btnRefresh?.addEventListener("click", () => {
    checkDayRollover();
    els.statUpdate.textContent = formatTimeDots(new Date());
    setIndicator("Siap Scan", "ready");
    focusRfidInput();
});

document.addEventListener("click", (e) => {
    if (!e.target.closest("button")) {
        focusRfidInput();
    }
});

loadDailyState(formatDateIsoLocal(new Date()));
updateClockAndDate();
setInterval(updateClockAndDate, 1000);
focusRfidInput();