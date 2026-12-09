/* =========================================================
   TETAPAN — ubah di sini sahaja
   ========================================================= */
const CONFIG = {
  // Tampal URL Web App Apps Script anda (berakhir dengan /exec)
  SCRIPT_URL: "https://script.google.com/macros/s/AKfycbxK9unuUJ0DPxRLlaZ7wiEHciiZePq-h7lIYu18G2IZQr9uFaSe-lN2-KD7JTOf_Xy8BQ/exec",

  // No. WhatsApp anda (format antarabangsa, tanpa + atau -). Resit akan dihantar ke sini.
  WHATSAPP_ADMIN: "60126748330",

  // Maklumat bank untuk bayaran
  BANK: {
    nama: "Maybank",
    akaun: "1622 6333 6118",
    pemegang: "Nurul Farida Liyana",
    qr: "qr-bayaran.jpg",   // gambar QR DuitNow (kosongkan "" jika tidak mahu papar)
  },
};

// Senarai apps & harga.
// PENTING: id dan harga mesti SAMA dengan senarai PAKEJ dalam Code.gs
const PAKEJ = [
  { id: "delima",    nama: "Semakan ID DELIMa",                 harga: 15, desc: "Apps semakan ID DELIMa" },
  { id: "kehadiran", nama: "Semakan Rekod Kehadiran",           harga: 15, desc: "Apps semakan rekod kehadiran" },
  { id: "pdp",       nama: "Tajuk PdP & Buku Latihan",          harga: 15, desc: "Apps rekod tajuk PdP dan buku latihan" },
  { id: "transit",   nama: "Rekod Transit",                     harga: 30, desc: "Apps rekod transit" },
  { id: "custom",    nama: "Bantu Saya Bina Keperluan Sendiri", harga: 50, desc: "Apps khas mengikut keperluan anda" },
];

// Pilihan kelas untuk Rekod Transit
const KELAS = [
  "Prasekolah",
  "Tahun 1", "Tahun 2", "Tahun 3", "Tahun 4", "Tahun 5", "Tahun 6",
  "Peralihan",
  "Tingkatan 1", "Tingkatan 2", "Tingkatan 3", "Tingkatan 4", "Tingkatan 5",
  "Tingkatan 6 Rendah", "Tingkatan 6 Atas",
];

/* ========================================================= */

const $ = (id) => document.getElementById(id);
const borang = $("borang");

function rm(n) { return "RM" + n.toLocaleString("ms-MY"); }

// Papar senarai pakej
$("senaraiPakej").innerHTML = PAKEJ.map((p) => `
  <label class="pakej">
    <input type="checkbox" name="pakej" value="${p.id}" />
    <span class="info">
      <span class="tajuk">${p.nama}</span><br/>
      <span class="desc">${p.desc}</span>
    </span>
    <span class="harga">${rm(p.harga)}</span>
  </label>`).join("");

// Papar maklumat bank
$("infoBank").innerHTML = `
  <div class="bank-info">
    <div>Imbas QR atau pindahkan ke akaun berikut:</div>
    <div class="bank-nama">${CONFIG.BANK.nama}</div>
    <div class="bank-akaun">
      <b id="noAkaun">${CONFIG.BANK.akaun}</b>
      <button type="button" class="btn-salin" id="btnSalin">Salin</button>
    </div>
    <div>${CONFIG.BANK.pemegang}</div>
  </div>
  ${CONFIG.BANK.qr ? `<a class="bank-qr" href="${CONFIG.BANK.qr}" target="_blank" rel="noopener" title="Buka QR (boleh simpan & imbas dari galeri)">
     <img src="${CONFIG.BANK.qr}" alt="QR DuitNow ${CONFIG.BANK.nama} ${CONFIG.BANK.pemegang}" />
     <span>Tekan untuk besarkan / simpan</span></a>` : ""}`;

$("btnSalin").addEventListener("click", async () => {
  const no = CONFIG.BANK.akaun.replace(/\s/g, "");
  try { await navigator.clipboard.writeText(no); } catch (_) {}
  $("btnSalin").textContent = "Disalin ✓";
  setTimeout(() => ($("btnSalin").textContent = "Salin"), 1500);
});

$("tahun").textContent = new Date().getFullYear();

/* ---------- Rekod Transit: baris subjek ---------- */

function tambahSubjek(fokus = true) {
  const baris = document.createElement("div");
  baris.className = "baris-subjek";
  baris.innerHTML = `
    <span class="no"></span>
    <input type="text" class="subjek" placeholder="Nama subjek, cth: Matematik" />
    <select class="kelas">
      <option value="">Pra / Tahun / Tingkatan</option>
      ${KELAS.map((k) => `<option>${k}</option>`).join("")}
    </select>
    <button type="button" class="btn-buang" title="Buang subjek" aria-label="Buang subjek">×</button>`;
  $("senaraiSubjek").appendChild(baris);
  nomborSemula();
  if (fokus) baris.querySelector(".subjek").focus();
}

function nomborSemula() {
  const semua = [...document.querySelectorAll(".baris-subjek")];
  semua.forEach((b, i) => {
    b.querySelector(".no").textContent = i + 1 + ".";
    b.querySelector(".btn-buang").disabled = semua.length === 1;
  });
}

$("btnTambahSubjek").addEventListener("click", () => tambahSubjek());

$("senaraiSubjek").addEventListener("click", (e) => {
  if (e.target.classList.contains("btn-buang")) {
    e.target.closest(".baris-subjek").remove();
    nomborSemula();
  }
});

function senaraiSubjek() {
  return [...document.querySelectorAll(".baris-subjek")]
    .map((b) => ({
      subjek: b.querySelector(".subjek").value.trim(),
      kelas: b.querySelector(".kelas").value,
    }))
    .filter((s) => s.subjek || s.kelas);
}

/* ---------- Jumlah & paparan bersyarat ---------- */

function pakejDipilih() {
  return [...document.querySelectorAll('input[name="pakej"]:checked')]
    .map((el) => PAKEJ.find((p) => p.id === el.value));
}

function kemaskiniJumlah() {
  const dipilih = pakejDipilih();
  const jumlah = dipilih.reduce((s, p) => s + p.harga, 0);
  $("jumlah").textContent = rm(jumlah);
  $("ringkasItem").textContent = dipilih.length ? dipilih.length + " apps dipilih" : "Tiada apps dipilih";

  const adaTransit = dipilih.some((p) => p.id === "transit");
  $("blokTransit").classList.toggle("hidden", !adaTransit);
  if (adaTransit && !document.querySelector(".baris-subjek")) tambahSubjek(false);

  $("blokCustom").classList.toggle("hidden", !dipilih.some((p) => p.id === "custom"));
}

borang.addEventListener("change", (e) => {
  if (e.target.name === "pakej") kemaskiniJumlah();
  e.target.classList.remove("invalid");
});
borang.addEventListener("input", (e) => e.target.classList.remove("invalid"));

/* ---------- Pengesahan ---------- */

function sahkan() {
  let mesej = "";
  const gagal = (el, m) => { el.classList.add("invalid"); mesej = mesej || m; };

  const dipilih = pakejDipilih();
  if (!dipilih.length) mesej = "Sila pilih sekurang-kurangnya satu apps.";

  if (dipilih.some((p) => p.id === "transit")) {
    const baris = [...document.querySelectorAll(".baris-subjek")];
    let ada = false;
    baris.forEach((b) => {
      const s = b.querySelector(".subjek"), k = b.querySelector(".kelas");
      if (!s.value.trim() && !k.value) return; // baris kosong diabaikan
      ada = true;
      if (!s.value.trim()) gagal(s, "Sila isi nama subjek.");
      if (!k.value) gagal(k, "Sila pilih Pra / Tahun / Tingkatan.");
    });
    if (!ada) gagal(baris[0].querySelector(".subjek"), "Sila isi sekurang-kurangnya satu subjek untuk Rekod Transit.");
  }

  if (dipilih.some((p) => p.id === "custom") && !$("keperluan").value.trim()) {
    gagal($("keperluan"), "Sila terangkan keperluan anda.");
  }

  ["nama", "telefon", "emel", "sekolah"].forEach((id) => {
    if (!$(id).value.trim()) gagal($(id), "Sila lengkapkan ruangan bertanda merah.");
  });
  if ($("emel").value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($("emel").value)) gagal($("emel"), "Format emel tidak sah.");
  if ($("telefon").value && !/^[0-9+\-\s]{9,15}$/.test($("telefon").value)) gagal($("telefon"), "No. telefon tidak sah.");

  return mesej;
}

/* ---------- Mesej WhatsApp ---------- */

function binaMesejWhatsapp(data, id, jumlah) {
  const garis = [];
  garis.push("*TEMPAHAN TEACHERSMART WEBAPPS — " + id + "*", "");
  garis.push("Nama: " + data.nama);
  garis.push("Sekolah: " + data.sekolah);
  garis.push("Telefon: " + data.telefon);
  garis.push("Emel: " + data.emel, "");
  garis.push("*Apps diperlukan:*");
  pakejDipilih().forEach((p, i) => garis.push(`${i + 1}. ${p.nama} (${rm(p.harga)})`));

  if (data.transit.length) {
    garis.push("", "*Rekod Transit:*");
    data.transit.forEach((s, i) => garis.push(`   ${i + 1}. ${s.subjek} — ${s.kelas}`));
  }
  if (data.keperluan) garis.push("", "*Keperluan khas:*", data.keperluan);
  if (data.catatan) garis.push("", "Catatan: " + data.catatan);

  garis.push("", "*Jumlah: " + rm(jumlah) + "*", "", "Resit bayaran saya lampirkan bersama mesej ini.");
  return garis.join("\n");
}

/* ---------- Hantar ---------- */

borang.addEventListener("submit", async (e) => {
  e.preventDefault();
  $("ralat").textContent = "";

  const mesejRalat = sahkan();
  if (mesejRalat) { $("ralat").textContent = mesejRalat; return; }

  if (CONFIG.SCRIPT_URL.startsWith("TAMPAL")) {
    $("ralat").textContent = "Admin: sila tetapkan SCRIPT_URL dalam script.js.";
    return;
  }

  const btn = $("btnHantar");
  btn.disabled = true;
  btn.textContent = "Menghantar...";

  const adaTransit = pakejDipilih().some((p) => p.id === "transit");
  const data = {
    nama: $("nama").value.trim(),
    telefon: $("telefon").value.trim(),
    emel: $("emel").value.trim(),
    sekolah: $("sekolah").value.trim(),
    pakej: pakejDipilih().map((p) => p.id),
    transit: adaTransit ? senaraiSubjek() : [],
    keperluan: $("keperluan").value.trim(),
    catatan: $("catatan").value.trim(),
  };

  try {
    // text/plain mengelak CORS preflight yang tidak disokong Apps Script
    const res = await fetch(CONFIG.SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(data),
    });
    const hasil = await res.json();
    if (!hasil.ok) throw new Error(hasil.mesej || "Ralat pelayan.");

    const pautanWa = `https://wa.me/${CONFIG.WHATSAPP_ADMIN}?text=${encodeURIComponent(binaMesejWhatsapp(data, hasil.id, hasil.jumlah))}`;

    borang.classList.add("hidden");
    $("berjaya").classList.remove("hidden");
    $("noTempahan").textContent = hasil.id;
    $("btnWhatsapp").href = pautanWa;
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (err) {
    console.error(err);
    $("ralat").textContent = "Tempahan gagal dihantar: " + err.message + " Sila cuba lagi.";
    btn.disabled = false;
    btn.textContent = "Hantar Tempahan";
  }
});
