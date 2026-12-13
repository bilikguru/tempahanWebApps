/* =========================================================
   TETAPAN — ubah di sini sahaja
   ========================================================= */
const CONFIG = {
  // Tampal URL Web App Apps Script anda (berakhir dengan /exec)
  SCRIPT_URL: "https://script.google.com/macros/s/AKfycbz92deOIfnlA08WogHDxeIyY0deEYwu1ulRen525BGnYIPSHS1wZDTf7vjXs3PvgJCdNg/exec",

  // No. WhatsApp anda (format antarabangsa, tanpa + atau -). Resit akan dihantar ke sini.
  WHATSAPP_ADMIN: "60126748330",

  // Maklumat bank untuk bayaran
  BANK: {
    nama: "Maybank",
    akaun: "1622 6333 6118",
    pemegang: "Nurul Farida Liyana",
    qr: true,   // true = papar QR DuitNow (gambar disimpan di hujung fail ini). false = sembunyikan
  },
};

// Senarai apps & harga.
// PENTING: id dan harga mesti SAMA dengan senarai PAKEJ dalam Code.gs
const PAKEJ = [
  { id: "delima",    nama: "Semakan ID DELIMa",                 harga: 15, desc: "Apps semakan ID DELIMa" },
  { id: "kehadiran_pdp", nama: "Checklist Guru Subjek (Kehadiran / Senarai Tajuk / Buku Latihan)", harga: 15, desc: "Satu apps: checklist kehadiran, senarai tajuk dan buku latihan" },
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

// Papar maklumat bank (dipanggil di hujung fail)
function paparBank() {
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
  ${CONFIG.BANK.qr ? `<a class="bank-qr" href="${QR_DUITNOW}" download="QR-DuitNow-TeacherSmart.jpg" title="Simpan QR ke galeri">
     <img src="${QR_DUITNOW}" alt="QR DuitNow ${CONFIG.BANK.nama} ${CONFIG.BANK.pemegang}" />
     <span>Tekan untuk simpan ke galeri</span></a>` : ""}`;

$("btnSalin").addEventListener("click", async () => {
  const no = CONFIG.BANK.akaun.replace(/\s/g, "");
  try { await navigator.clipboard.writeText(no); } catch (_) {}
  $("btnSalin").textContent = "Disalin ✓";
  setTimeout(() => ($("btnSalin").textContent = "Salin"), 1500);
});
}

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

  ["nama", "telefon", "emel"].forEach((id) => {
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

// No. tempahan dijana di pelayar: TS + yymmdd + 4 aksara rawak (cth: TS261210-K7Q2)
function janaNoTempahan() {
  const d = new Date();
  const yymmdd = String(d.getFullYear()).slice(2) +
    String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
  const huruf = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let r = "";
  for (let i = 0; i < 4; i++) r += huruf[Math.floor(Math.random() * huruf.length)];
  return "TS" + yymmdd + "-" + r;
}

// Rekod ke Google Sheet di belakang tabir. WhatsApp TIDAK bergantung pada langkah ini.
// Status dipaparkan di skrin "Tempahan diterima!" supaya mudah dikesan jika ada masalah.
function statusRekod(teks, jenis) {
  const el = $("statusRekod");
  if (!el) return;
  el.textContent = teks;
  el.className = "status-rekod " + jenis;
}

async function rekodKeSheet(data) {
  if (!CONFIG.SCRIPT_URL || CONFIG.SCRIPT_URL.startsWith("TAMPAL")) {
    statusRekod("⚠ SCRIPT_URL belum ditetapkan dalam script.js", "gagal");
    return;
  }
  statusRekod("Sedang merekod tempahan…", "proses");
  const badan = JSON.stringify(data);
  try {
    const res = await fetch(CONFIG.SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: badan,
      redirect: "follow",
    });
    const teks = await res.text();
    let hasil;
    try { hasil = JSON.parse(teks); } catch (_) {
      throw new Error("Jawapan bukan JSON (HTTP " + res.status + "), semak akses Web App = Anyone");
    }
    if (!hasil.ok) {
      statusRekod("⚠ Tempahan ditolak oleh sistem: " + (hasil.mesej || "Ralat pelayan") + " Sila tetap sahkan di WhatsApp.", "gagal");
      return;
    }
    statusRekod("✓ Tempahan telah direkod", "berjaya");
  } catch (err) {
    console.warn("Rekod (cara 1) gagal:", err);
    // Cara 2: hantar tanpa membaca jawapan (mengelak sekatan CORS sesetengah pelayar)
    try {
      await fetch(CONFIG.SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: badan,
      });
      statusRekod("✓ Tempahan dihantar untuk direkod (" + err.message + ")", "berjaya");
    } catch (err2) {
      console.warn("Rekod (cara 2) gagal:", err2);
      statusRekod("⚠ Tempahan belum direkod: " + err.message + ". Sila tetap sahkan di WhatsApp.", "gagal");
    }
  }
}

borang.addEventListener("submit", (e) => {
  e.preventDefault();
  $("ralat").textContent = "";

  const mesejRalat = sahkan();
  if (mesejRalat) { $("ralat").textContent = mesejRalat; return; }

  const dipilih = pakejDipilih();
  const adaTransit = dipilih.some((p) => p.id === "transit");
  const id = janaNoTempahan();
  const jumlah = dipilih.reduce((s, p) => s + p.harga, 0);
  const data = {
    id,
    nama: $("nama").value.trim(),
    telefon: $("telefon").value.trim(),
    emel: $("emel").value.trim(),
    pakej: dipilih.map((p) => p.id),
    transit: adaTransit ? senaraiSubjek() : [],
    keperluan: dipilih.some((p) => p.id === "custom") ? $("keperluan").value.trim() : "",
    catatan: $("catatan").value.trim(),
  };

  rekodKeSheet(data);

  const pautanWa = "https://api.whatsapp.com/send?phone=" + CONFIG.WHATSAPP_ADMIN +
    "&text=" + encodeURIComponent(binaMesejWhatsapp(data, id, jumlah));

  borang.classList.add("hidden");
  $("berjaya").classList.remove("hidden");
  $("noTempahan").textContent = id;
  $("jumlahBayar").textContent = rm(jumlah);
  $("btnWhatsapp").href = pautanWa;
  window.scrollTo({ top: 0, behavior: "smooth" });
});
/* ---------- Gambar QR DuitNow (jangan ubah baris di bawah) ---------- */
const QR_DUITNOW = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAUDBAQEAwUEBAQFBQUGBwwIBwcHBw8LCwkMEQ8SEhEPERETFhwXExQaFRERGCEYGh0dHx8fExciJCIeJBweHx7/2wBDAQUFBQcGBw4ICA4eFBEUHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh7/wAARCAGOAWgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD7FWNUUKo2gdhUgFFHephFRVlsg1FoooqgCiiigBG6Gql/fWthZy3d7PHb28Kl5JZGCqgHqTU9xNHFC8kjhUVSzEnAA9c18ueJtW1L46eMbnT7e4ls/h3o0/lytESratMp5Gf7gP8Annjkx2No4Ki69Z2ijSlTlUkoRR0Xij47634g1CXSvhD4cOueU2ybV7v91Zo3+znG76/lmshtB+MuvfPr3xRfTi3LQaTahFT2DHBrty3h/wAKeHURjaaXplquFGQir/8AXP615L8SPHGs+JRY6L4NS90h5r2Irq10wt1ZMnhYydzA/TnFfnv+seZ5rW5cGlCn/M/6/I9iOCo0Y+/qyr4kbX/COv22ly/HvXLbUp13xx3cRmiAJwN55C5PrXY6f47+NfgtBdeINL0/xvowAMl1pxEdyqYznZ/Fx6A1yFjcR2Wi6nqfi46f4rOt6rHptzeaeoK28ITapYclfm528cmuS8JfFu8+FnjDU/AXioXF/pNjcNHaXCtulgTqv+8pBHHavWoY7MlD90/aSitU7e935dmreZhKlQdlNWTPr/4Z/Evwp8Q9M+2+G9QEroP39rKpjngPo6H+YyPeuzQ5Ir5K1nQbbUxD8UvhDqcNvrtuPMdbc4S9XjdHIv8Aexnr/wDXr334K/ECx+Ifg2DWYI/s15Exhv7Rj81vOPvKfbuK+jyvNKWYQ5orlktJJ7pnFiMO6MvJndUUo55qKeZIl3SOqKOrMcCvUOcloqmNQtGOBdW5bOMCUHmrSNuAOMUAOoqtPeW8BAmnhjJ5w7hTii1vLa5crBPDIQMkI4Y/pQBZooooAKKKKACiikOccdaAFx70GuI+J3xP8IfDmKzk8V6i1mt4zLBthZ92Bz0o+GPxP8IfEZLx/CmoPeLZFRPuhZNuc460AdvRikUkjnrRQAtFFFABRRRQAUUlZXirXtO8M6Be67rE3kWFknmTSbS21eOcCgDWorynwh8f/hn4r8T2Xh3Q9de61C9cpDH9mdQxAJPJGOgr1UGgBaKKKACiiigBDSdadSUmgKep2UN7btDMu4H8xRVtvT1orz62WYatPnqQTZpGvVgrQlYdRRRXomYUUUUAFFFNpMDxj9rbxTe6J8OI9A0iQpq/ia6TTLcj7yox+dh77eP+BVV8N6bpHgfwLaWBeK2stPtx5rtwM4yzH1JOaxPj66aj+0R8NtGmGYbdLq92noWCkg/+Oisfx38TfBFl47tPDGrjUbi7gmB8lLfdAZmxs3c/MV+mATntX59xgq+MxFPCUk3FJydj18tUYQc5Oz6E/lan4v1b/hKb7RJotJ0q2lk0mzum2yXcxGRKyn7oAGFz615jb+I/GPiHW9P8Kx+GtM0IaykjtqA/f3YiUEuwdiSGOMAn1r0bxv41vVRJLBpVnsiWvNO8pXW7AxvhEhIG8A5wueRXnsutavqWriLwMt1aazPYSp9t1u3aN3PX7PbDG1OM4AxmuPKaVRRvOCUfsr+W3f8AO+ptWS1s3f8AM7HwZrkOlfCvUtdtfCdvZ6ZYypFJHMQZLyOI7HkbAxuB5B5zg1yXjP4MP42+Ix8Uza0h0bWwjwkOqzpmIbAARhsYHuRTfHHjSC4+CPhjwbYqbbVdb/0KUS/KkJjcLIXPu5H65rq/H73ml/s+6ZJNpcsk1lBFFMUcxzWkqDYJEPqHA/BqtPE4aqqtJ8kqsnG++m19fND9ya5ZLZC/s/Rah4Lj8TeE/EUUW7Rts8VzHEA0sDZOcgZI449OnStvwrdjwB+0PYXNswTw/wCOodjqP9Wt2nKsPQkH/wAeNO8Ba1LqVnZWfiO1aLxLd6Fvu3dcMyLIUGR+JP41wviu9aX4OeBdbBPn6brtuiN3IErR9foBTyyrUp5u68tHJqMuzunqvmrk14weH5e2p9qox257dq+fP299afTPgmtrBNJDNfalDGrIxBwuXPI+gr6AtWElujZyWXP518h/8FH9UC2HhTRw3BlmuHAPoFUf1r9KPDPkKw17V7O/hvIdQuhLDIJI281jgqc+v0r9Wfhr4hi8UfD/AEPxFFIHF9YxTEj+8V+YfUHIr8ybbwTPc/Bm68eQpIVs9ZWxmHYI0YIb/vrj8RX07+yH8U4dI/Z88TW9/LmTwqktxAGOcxyAlF5/6aZH4igDxr9r3x3d+IPjZq8VlfzraaYVsoxHIQpKfePH+0T+VdF+wT4gvIvjWbC5vJnivtPlQJJIWBdcMOv4/nXlHw48JX3xD8VasZJGcwafeapdSf3iqMw/76cqPxrY/ZW1QaV8evC87OUV7vyWPs4K4/WgD9O2mULlmCjGeTis6TxHoMVwYJtd0xJf+ebXUYYfhnNeJ/tafDPxz4+t9FPgy/ljMbvFd2zXxhhZD0Zhn5sHI6GvBdU/ZB8fWmjS3za54fmuEjL+QJXBcjnAZgBmgD72juIpovNilSSM9GVgR+dCXULHAkQn03V+ZfwT+JHiPwJ4zh0q5v7ubSLmb7HqFg8paMox2ttGcKwyTkVjfF7Stc8D/ETV/D8uo32yCYtbv57/ADwuAyMOe6kUAfqiXATJOM1FJcxo5V5EB9NwzXBfAbxinjL4QaF4hmmDTm0CXbE9JIxtcn8s/jX5/fHTxnqXjP4v63qVjdXLQTXhgtEjkYAop2rgA98frQB9Af8ABSCRX03wiVYEebcdO2AtR/8ABOS5it9P8WmeVI082A7nbA6N3rhv2ovCUngv4L/DXRLqSSW+2zz3juSSZXAZhk+mcfhXnPwW+E3jP4nW+px+F7izjhtNn2hbm6MauTnaAADk9eSMD1oA/UG2uYJhmCdJl9UYMB+VSs2BX5YSXvxE+DnjiSw+3X2janZuGeFJiYpB1BIztZT619saN4m1X44/s03l74cu59L8RyQtA4t5jEVuY8EqGHRWGCP96gD2m81vSLLi81WxtiO01win9TUlhqmn367rG+tbpe5hlV/5Gvhe0/ZE+JOp25vNZ8RaJBcsMlZZpJnB/wBptuM/ia8n8WaL42+CXxAGnDVmsdRhVZ47iwuG2SKeh7ZHBBBFAH6k7z2/lVS91fS7MZu9Ss7c+ksyr/M18o/GX4n634k/ZG0Pxdp+oXWm6hdXiW149rKYyXQur8jHBwDj3r5l+FngTxT8W/E82j6TdQy3yQm4llvrhgNoIBJPJPWgD9R7DV9Nvzix1GzuyOognV8fkTXn/wC1IQPgH4vx/wA+B/8AQlr4B+I/gPxz8GvEdta6pcNY3E8Zltrqwum2yKOCQwwQQexFfQvhD4kav8QP2QfG1rr9w13qWj2/lNcv1mjYhlLH+8OR74FAHh37IrZ/aN8Ibugupf8A0RJX6ayyLGAXZVGccnGa/Mf9ksrF+0R4SkdwipczMzHoAIJMmu3/AGuvjdP438SL4a8M3ssegaZKwaSJyPtcvdjjHyjoPz9KAPv5LuB3CJKjMegDCpkbcM5BHtXyh+xX8H9RtLSH4h+LGn+0zqTplpK7Eoh481we57e3NfV60AOooooAKKKKAEbpRS0UXAKKKKACiiigApKWigD5v/aPUaX8d/hnr0nEUzz2DMegLLgf+h034n+C7TULvTPFdvpQu9W0a4SYLGAHniB+ZPcjqM9xXcftQ+Crjxd8Mp5tMVv7Z0aVdSsGUZYvHyUH+8M/iBWH8MvF1r4x8F2OtW7KJmQR3MQ+9HMvDqR2Oc/nX55xnGvhK1LH0notH8/89j2ctkpwdOR5NdXXh7xl46bSNEiC63zcfadUtWRdOjU5xHESN0hPzEmsf4g+OfEfw6+JGlaZf+J4vFsDyJLd2s1mqNC27grg/K3cYP8AOvW/i4kuj6HN410ixtZda01dolliLboWIDq2OcDOc84xXnXiHwBZeH7W6+JmuzJr/iS9mjayjQH7Ks8pCx7RzvAznn0rky3G4fEQjOS9xpxUXq+b16L7jWtTlHTr+hF8XPhc178NzqtgW/tOwu59SgwCMxyuHZPqBtP1zW98X/F7aN8JrLTPEdlJcNrOmm2kliGWS48tSvHcE1Hr2mXngR/DmrN4i1C61bUtQS31KG6uN0N0jAmTCHhAnqMDFcf4u+IunfEH4leHfDOlwLLHY+IA0cijKvEgGWPbBIY/QUYelXxE6Tfv04OUubZry+8KkoRT6N6EfjTxZN4J8b+GNQ1QyK7+EWhlRvveY0Z2g/8AAwK09WsJx8H/AIbeFZT/AKfqus20pXHzY3GQ8f8AAhWFrFiPjN+0SzQjzPD+jbUuLkcoyx8kA9Pmbge3NerfC20b4iftCPrcEQbw34Nt2t7ORV/dvdNwceuOf++RXu4SiqlehTUbSXvS8t+VficlSVoSffRH05AvlxBMfdUAfhxXwV/wUI1dbz4tWOmRvkWWnJkejOSf5V984Kr3xxwK/PL9qXwf488T/G/X9RsPB+u3VoHWKCaKxkZGVVA4OOR1r7E8w9a/Zs8DR+K/2PtZ0eVN0mqzXMkRx0kTAT9VFfHkGqapolpq2ixStDHegQXkfTcEfOD+Ir9J/wBlnQ7zw98C/DumX9nLZ3QiaSWGaMq6szk4IPNfHH7Rvwc8Y2vxm8Qt4e8J6vqGmXdyLq3mtLR5Ix5gDFcgYBDE8UAeq/sF+DV/4QLxV4muYgX1JGsYSR/Aq/N+Zb9K+XPCNwdB+Kum3B+X7DqyZ9tsuK/S/wCCng6LwT8LND8NbNs1vaj7Tx1lb5nP5kj8K/Pz4k/C7x/B8Sddl07wbrtxbjUpXglhsZGRhvJBBA+lAHuv7Wn7QfiTw/4ql8FeDLlbBraGNr29VQZCzoHCoT90BWBz71xngv4MfGX4k+HbbxNqPjCWysr1BLEby9ld3Q9DtXoD71p/tGfAzxhr5sviF4d0q4vpL7TrY6jYiMi4ilSJUJ2nrnbyBzXH+EPiz8efBfh+Dwva6XfNa2qmKBLvRneSNR0UHGcUAeOpZyWHjUafLKJpLe/ETOP4ir4zzX1j+3n4AM/hvRfiBZxZkt4ks77A6oRlGP0OR+VeBeFPhh8TvEvi+G+j8GayzTXQnmlktGijGXyTlgAK/Rrxx4WtPF/w+v8AwtqK7Y76zMJJHKPjgj3DAGgD4f8AgR8W28I/Abx7oLzlLyOJX0z5ud0xEbY+md1Yn7HPgX/hN/jDaz3UZfTtHAvrksMhiDiNT9W/lXkGtadc6Tq15pd0ALi1neCVVORuViDj1GRX6BfsOeBv+EW+FC6vdQbL/XZBcuWGG8oAiMfT7x/4FQB59/wUhXGm+ECBj95OMf8AARUX/BOAj7L4sycfvbf/ANBaup/by8EeK/GGkeHZfDOhXmrCyeVp1tk3soYDHy9T07V8xfDzVfjN8Mjf2vhzSNe0t7zaJ0bSWYkjOD8yHBGaAPQf+ChUthJ8XNMitSpuYtJQXWPUuxUH8MVX+DPxQ1D4Ufs96pfafBHLqGrawYbAy8xpsiXzJMd8ZHHr9K5Xwt8Hfi78UPFbX+raXqcJuJd11qWqoY1Gep+bBY+wHavpT4yfs5xXvwT0Twx4OAk1HQWaWPzTt+1s/wDrCewYnBH0xQB4N8PoPjb8edVvGt/Ft5Ha25H2meS6MUMZboAqfyArhvj98P8AW/hz4ut9G17W01i7ltFnE6M5AUsRj5+e361veBdR+NXwZ1G9j0rw9q1mtyQJ4LjTGmhfHQ5x1HqDVDx//wALa+LfiaHWNW8I6rc3axLbxm20uSNNoJIB4x3oA7jWjn9gnQ8/9B+b/wBDerH/AATyX/i7+p/9geT/ANDSuj8VfDvxpY/sY6L4Xm8N6g2sprLztZxRGSRUZ2IJC5xwRUX7CXg7xZ4e+Kmo3mveG9V0y2bSnjWW6tXiUsXTjJGM0AWP+CkfGs+EAP8An2uf/Q0rj/gKSv7MHxZI7xQj9DXpX7f3hXxL4k1bwq/h/wAP6pqqwW9wJTaWryhMsuM7QcdK5b4K+C/Fth+zf8T9MvfDWrW99eJELa3ktHWSbA52rjJ/CgD5/wDhRomq+JvHtloWh3xstRvFnSCUHHzeS5257bhkfjVfw80Xhf4gWj+JNJ+1R6bfL9sspcruCt8yn/POK9X/AGXPh/430r49+FdR1LwlrdlZwXMjSzz2UiIg8pxySOOSK9U/bY+CV/qmoQePPB2lXN5dzssWpWlpAZHc4+WUKozns34GgD6l8Da3pPiPwzYa1ocsUun3UCvA0fAC+mOxHTHtW7kHpXxl+xjq3xH8E6u3g/xJ4P8AEcOgX8m+GaawlC2s3rkjhW719lxnI7j2PagB9FFFABRRRQAUUUUhBRRRTGFFFFABRRRQA2RQykEZBFfMPxM8H678JvGt54+8H2L3/hTUmD63pcAy0Dd5kX05J46V9PnoahaCORCjoGVgQQQCDnrXPisNSxVJ0ayvGW5dOpKnLmieN+FPE3h3xjoIvdHvbe9tZUxJGfvLkYKOp5B9jWYvw98Ji+tLiLShEbSdbiONJW8sOOh2Z28ZyKueP/2edD1HVJNf8GavfeD9ac72eyP7iVvV4/8AD8q5MaN+0V4ebyTYeGfFcSdJvMaGRx78jB/CvzjHcGY2hJvL6vuvpex7NLMabX7xam/418LeF79zr3iHTBqRsIG8tHDMqjOThB1Jr548MfCbxxr/AIw1DxU8UHhHTLqWTa0oCSRwtxhEH3fl9cV7ULj9obUX8iD4f+H9NY8GWe9LhffAarNh8CvG3i11l+JvjqUWnH/Er0YeVGfUM/p+H4135Fkub4Om6U2knpdu9l5LYzxWJoVGpdjhNOSHUU/4VR8Erbcz8arrhB8uBOjnfj5nI4445wK+ovhb4L0rwF4QsvDmkxgRQLmSUj5ppD9529yat+C/B/h7wdpEeleHNMh0+0THyxjliO7Hqx9zW+q4Oa+ywWCp4SPLHVvdvds8yrVdR67CkZxntTdgz1OPrT6K7jIaowKTZznJ60+igBpXPekKejEelPooAZsGeg/Ck8sE5yakooAjMYIx1Hoea4P49+LpfA/wv1jXLVWe9WAxWaqpJMrcKceg6/hXoFQ3FtBcLsniSVc52uoYfkaAPyt+FXgjV/HPxO0jQntrki+uw1zLIhG2MZeRiT3wD+dfqZpdlb2Gn29jaRrHBbxrFGijhVUYA/Slh06wglEsNnbxSDgOkag/mBVoDFACFcj+dN8sZzuIqSigBmzGME0bPl28H14p9FAEZjyep/OlMa9iR+NPooAZt/WkVMHJOeMVJRQBHs68/lTtuepp1FADAnPU0uzkkmnUmKAG7Pc0qrjPPWnUUAFFFFABRRRQAlFBopWAWiiimAUZHeikoAWiiigApKWigBMD0pAg9BTqKAG7FB4GPpRtGMY4p1JxQAYFFLRQAUUUUAFFFFABRRSUALRSZ7UtABRRSUAGDS0UlAC0UUUAFFFFABRRRQAUUUUAFFFJQAtFJS0AFFFFABRRRQAUUUUAFFFFABRRRQAVR1zVLDRdKudV1S6jtbK1jMk00n3UUdSavV5x+0wCfgN4ywcY0uT+YoA67wn4n0HxVpC6t4e1W21KyLlPOgbI3DqPY1VPjTwwPGf/AAhx1i3/ALd8rzvsXPmbCM5/KviD9mfxjrfwgutF1XWC7eC/F+Y3l52W88bld/oGAIz6qfavV4Jo7r9v5Z4nSSNtERkZeQwMAIIPpzQB9UiQEZyMetG8EZzxXhnwY+J/iXxZ8ZvHfhLVRZjT9CmZLUxRFZCBKUG4554pvhL4p+JdT/ab8RfDq6SzOkafaPNCVjIlyApGWz/tGgD3UOpOARmjeMcGvj/w38b/AI3eNtY17w74M8OaVfXtndOBcOgWOGJWYYbc2CzEV3viD4nePtC+Lvw78FahHp6NrVvH/ao8rJWYhg4RgcAZFAH0GGBOdwNcXffEnwxa/E6D4eyXE39uXEAuI4xCdhUgkfP0HArgP2iviX4m8CeOfA2j6G1p9m1q6aO78+Iu20PGvy88cMa4rxCS37fOiE99ITv/ANMnoA+qGYBSScAdzXm978dPhTZXk1rdeNtMimhcxyId2VYHBHT1r0S7OLV8eh/lXwP8DNW+Dum+K/HQ+Kltps0smp5sTeWjTYG+TfjAOOdtAH2X4N+KHgTxhqT6b4a8S2WpXaxmQxRE7to6nke9dgXGeWArxz4Q3Xwf1JtS1T4TaRo7alawGNmtrMwFiwJVCxA4JArz3X/Gv7TOn6Hd+LLjQvDOn6dZq08mmsQ84iU8nr2HPrQB9T5GM5oyB1NfO+v/AB21Gf8AZjT4m6DZ29vqPnpbyQzLvjR/M2v3Bx3FQ/B3x/8AHHx/q2ga6/hzTNO8HXAAuZnGJZwFw0qAnOCw44NAHq3w/wDif4X8b63rWj6DcTSXWjS+Vdb4iik5IyueoyD+VdsXDL1FfPfwL+Jr6pr3xLn1fTdH0600G4kkkmsrby3kVS+WkI++2F61yvhb4qfHv4jPf+J/AWgaPH4cs5ykMF2MSXOOSqsTy2Pw5oA988B/Enwx4x17WtG0W4nku9Il8u6EkJRQcleCevINdnv5wTXx/wDsRX9/feOfiHfXFp5F9M/mvbs2NkhkclPzOK2tf8Z/tN2Wm33iuTQvDun6ZZh5n06Qhp/KUnJ654HPr7UAfU456Vz3jXxn4Z8G2sF14m1e20yGeTyonmzhmxnAxWL8CviDb/En4dWHiaKD7PLJujuIgchJFOGAPpXin/BQ8E+BvDpwP+Qp/wCyUAfUUcySwLKjhkZQwbsQa4u5+J3ha3+KEHw6luZ112aDzkTyTsxgnG71wK6rRlP9jWY4z9nj6/7orwrXfHN5b/td6d4Mi0nRfKl04H7c9mDdLlGbaJOoXIHFAH0CGGTzzTgy88jivBvgT8UvE3iD4k+MPAnjKO0j1LSJSbYQR+WHjU4PBPPBQ/jVf4ffFLxp42+J3ja00G3sbvw3oEckVopXD3NyMhF8zPALA8+lAH0DuBwQQQaRWVhkHP0r5W8S+N/2l9D0ObxfqmjeGYNMtR5s+m5DTrED3Oc+/Brovid8c9Tsv2ddH+JfhW3t47jULhInhuVMixNllkXGezKcH0oA+h9wo3D1FfI/iv4tftBaH4XsfiFe+HNGtfC8piaS2Ybptj/dZucruOMY6ZFev+JfG3jTV/hJo3in4ZaDb6lqOq+U5juJQq26MOXOSAcHj9aAPWiQKM18n3Xxf+MXw18WaPb/ABQsdDvdG1WfyvO07G6IkgHkHqMg89RX1bAQU3A5B5B9aAOH8UfF74c+Gdbm0bXfFdhY38GPNhlLblyARnA9CKteEPid4C8WXps/D3irTL+5AJ8lJMOQOpAPJ/CvlD4g6n4D0v8AbI127+IVvbz6KLbYyz2xmQyGJNvygVmeJpvh94v+Nngu1+CVrBpVzDcrLd3cSfZIyFcHAViCWAyOBk5xzQB9eal8TvC+m/ErTvh9c3Mo1rUIy8KiIlOATgt6kA1228DvXgHjDxvf6f8AtaeFfCUel6PJBfWpD3cloDdoCkrELJ1UfKOK5jXPjD8Wrz45eI/h14L0jStQa1LJatMu0QKNp8yRs4I5xQB9TbwR1FZVp4m8P3evz6DbaxZy6rbrvmtFlBlQccleo6j868D+Dvxc+IU3xR1P4YfEnTrGLXY7dpbWW2jKoxChgDzypB6ivGvAEnxjm/ab8SHSjoQ8XLA4vxKD9m2DYDt754WgD6/134oeFtJ+JGm+Abu5mGs6hGJIUWIlADnGW7ZwfyruF+6K+d/FfjfWtM/aV8D+EbvStDlkvLBGuLs2gaeN2DbxHIeVUla+iF4UCgBaKKKACiiipYBRRRVAFec/tLZ/4UR4yABJOlyAAD6V6NUV1bw3UDwXEKTROMOjqGDD0INAHzR8B/AOm/ED9kbTvDerQgGTzmt5CvzQy+Y21x/noTXlH7NGneJtF/arg0fxT50l9plnNZBpMnMaJhNp7jAGDX3ZZWdtZW629pbxW8K/djjUKo/AVF/Zmn/b/wC0BZW4u8Y88Rjfj/e60AfHHg/xnpnwg/ab+IEvjaG8s7XWZnktJ0gaRWBk3rwBkgg9R6Va+AuvR+Kv2wPFHiO2sru0tbzT5mhS5jKPtGwAkHpkDOOeor621PQNF1KaKbUNKsruSIgxtNArlMemRxU0GlafFdtdxWNsk7LtMqxAMR6ZHagD5i/YZjKa58RHePGdSABIx/HJUH7Vt1P4O+O3gL4h3tlcTaJYOPOeJckEMcj0Bw2ecZxX1JYaVptg0psbG3tTK26QxRhdx9Tgc07UtNsNSt2ttQtIbuBusUyB1P4GgD4p+PHxN0H4mfFb4dzeF4r6WysbwBrqa3aNJHaSMlVyOcADJ9TXa67k/t66KxBwNJQcD/pi3+NfTEfh7Q4o4Y49IsUSBt0KrAoEZ9V44qdtK05r8ag1lbtdhdonMY8zHpuxmgCW6BNu3+6a+SP2OvCfh7xD4k+JB8QaFY6k8GqoIjdW4coC0ucFhxnivr5gGXBHFVLDTbCweR7O0gtzId0hjjC7z6nA57/nQBwHxI0BfCHwr8T3Hw60S007VmsmaIWVuEZ2HcADkgZxXxx4eufhfqPwtvbjxJqfijVfHs0cy/ZVlmZvNOdv+yU7kk9jX6IOocYIzWTB4Z0C3vJLyHRdPiuJBh5Ut0DsD1ycUAfEdpGf+GBLpADn+3MkYPH70V9Yfs/Js+Cng0FcH+yoO2MfKK7NdD0gWBsP7NszaM24weSuwn1xjGatwWsFtAkFvEkUSDCIgwFHoBQB8Z/s96FeeJW+N+i2hKT6i08MJOR87PLjn0qb9nX4z+Hvhb8PrzwP4zsNSsta026maK3S1ZzdFmPyrgcHIPXAxgg19f2OladYySyWdlb27ynMjRxKpc+pwOar3fh7Q7u+S+udJspbpPuzPApdfoSKAPiv9nXU/EUlv8Xta0Gznt9ZltWubaBkJdHaRzjBHLAE8e1ct4euvhle/C3UrvxRqfijVPHsyzKLUTTM4kOdn+zsx94n34r9BLTSdOtJ5J7azghllOZHSNVL/Ugc1Wi8M+H47qS7i0XT0uZM75Vt0DNnrk470AeJ/sGxlPgVDkYB1Cc/qP8ACud/4KG5/wCEC8PkIzbNUydo9EzX05p9hZ6fbC3sbWG2hBzsiQKM+uBTNR0yx1KMR39nb3SA5CzRK4B/EUAeD6b+1Z8KEtLa2Mmvb0jVCf7NbGQMetchfSpqP7dmg6lAHNvcaQk0ZZcHaYWIz6da+m18L+HVbK6Dpq/S1T/CrLaXpqXS3q2NuLmNAizCIb1UdgcZxigD5O/a2XUvhj8WdL+Knh2NVbU7OWxu8ZCmURlVY4/2cH/gIrb8B+FvEvgT9jvUtQ8PpKnijU7Q6gzIv74B2HT/AGhHk/iavePPhJ8UPiX49S18ba7pi+CrPUnura3tlAmeLPCHjOdvGSe9fR8dvEIRGqhUUbQAOgxjFAH54pd/DO9+D9xNe6t4p1fx9NA/nQGWdjHJn+L+HywM9SfwrofFkUj/ALBXhiNEYuusSZABJ/10vtX27beGPD1tPPPBounxSzjbM626AuPc45qdtE0lrFLA6bafZEO5YPJXYDnOcYx3P50AeE/tExN/wxy6YBYaXp36NFmvI/iRq2v6d8APhNaR3epWHhq4hI1e5sdwkUBlwGx0GCxHqRX2xc6dZ3NmbK5tYZrUgAwugKYHQY6YHH5VHNpGmTacNNlsLZ7IDb5DRKY8em3GKAPz0+NMPwv87w7H8NZ9Wvz9pX7ZeTtK0JJK7Vy/8fc4HFfopbEeSCDwfWs6Pwx4djtktk0TTlgR/MWMWyBVb1Ax1rUCAUAfEfjrxD4S8L/tk67q3jaz+1aUIPLKG0+0Dc0KbflP41k/HDxD4M+Jmq+HtN+DfhG8j12O6yb23sPsoUHG0Hb6HncRxjrX3DeeHtDvbhrm70iwnmbG6SS3VmOPcipLHRtKsSTZada2pPUwxKmeMdhQB8y+NbecftveATcHfKmn/vGAPLiCXJ+maPg/Gw/bd+IUmGCfYpO2MnfFX09JplhJfR372cDXcYwk5jBdR6BsZHeiHS9PhvpL6Gyt47qQYeZYlDsPc4yegoA+Xr3ef+CgSkKSo0lFB9P3HrWAPFmkfC79sbxVrPi5bm0sdQt2S3lSAuHLBSp45IO0ivr4aTpw1H+0TY2/2zGPP8pfMxjH3sZqDU/D2h6pPFPqWk2V7JF9xp4Fcr9CRQB8zfEWZNR/bT+Ht9bBjBLp0ciMVPKneR9OD3r6tXkCqb6Vpz3kV41jbNcxDbHKYl3IPQHGRVwDAAoAWiiigBDRS0VEtwCiiirAKKKKACiiigAozRg+tFACUtFFABRRRQAUUUUAFFJS0AFFJRQAUDiiloAKSjNFAC0DikooAXNIRmiigBNo9KcOKKKACikpaADNFJRQAtFJS0AFFFJg0ALRSUtABRRRQAUUUUAFFFFABRRRUtXAKKKKoAooooAKKKKACkpaQ9KAIp7iCEZmlSMHpuOKh/tTT8/8fkH/AH2K8e/ankaPRtIIJH+ktn/vmvI/Dng7xH4mt2u9IsvtESNsYmQLg/jS1ufW5dw3RxWCWLq1uRbH19/aen97yD/vsUf2lp//AD+Qf99ivlSb4V+PAfk0bd7+en+NCfCzx/j/AJA5/wC/6f40uZ9jf/VzLv8AoMR9VNqengZ+2wf9/BTf7W0//n9t/wDv4K+WLj4XePPLONGJ7f69P8a4vWtL1LRNTl0zVbfyLpACyFlbAIzQm+p0YfhDCYluNHFKTSv/AFqfcyOrjKsCDyCKZcXEEADTSpGD0LHGayvBOf8AhFNMJ/59Y8f98iuI/aB8Na34l0jT4NDtPtMsNwXkAkC4XGM89aqx8hhcLTq4tUKk1FXs32PTILmCdC8MySKDglTmnvIiKWZgoAyST0rwv4X65a/DXS59F8YSvZ3s8pnjiVTJlMdflzXR+Ivib4T1fRLvStP1CRru8iaCEGB13Owwo3EYB5obSOyvktaFZxppyhfSSWjXc9LgvbSdtkNxHI2M4VsmpwRj6V82fDfR9V+Heu/8JD4vtzY6csJh83eJPnYjAwuT2r2/wh4t0PxZDcy6HdtcJAypITGy4JHH3h7ULUjMss+qybpS54fzLa5tyX9nHKY3uYlcHBBcDFOivrOVxHHcxO56BXBNfJvxXy/xK1uNfvm4AAzjkquK2/Buga74F8S2viXxNaNZ6TbhhLMXD/eGBwMnrUpts9qfC9OGFjWdb3pK6jbV+SPpi4vLa3wJ544w3Tc2M0sNxDOgkhlSRD0ZWBH514N8TLsfFEWS+CS9+bDf9pH+rKbgNv3sZzg16L8GtD1LQPAVtpmqxeRdo8hZN27ALEjkVSd2ePisrhh8LGpOf7xvWPVeZ2K39m0gjW5iZycABhnPpVkEEda+atO8G+JPDXjVfEuq2P2fSrO9e5mm8wNtiBJyAOemK9OPxj8CZUDV346/6O/+FK/cvFZNKLj9VftE1dtLZ9j0bcPWq4v7MybPtUW/O3bvGc+lZfhrxDpXijS3vtHuTPbq5jLlSvzDHGDz3rwXWfAvimy+IVx4imsCmlw6j9qecSL8sQfcTjr0HSqMcBlscROdOvPkcVs+/b1PpOW4hiGZJFQerHFJDcwTKWhlSQA4JU5xXgPxu8eeHfEPhOGz0m/ae4Fwr7fKZRgZ7kYqj8CvHmgeGdGv7fW714pZZw8YETNkbR3Aqbq56MeGcTLAPFWfMnbltr6n0Q9/ZJKY3uoQ442lxmpJLmGJS0sqovqxwK+ax4M8Ra740bxNpdkZdKvL1biGYyBdyZHODyOlek/tEAxfDOUgkFZ4R/48KZzVMoprEUaEKt3PfTZ9j0VtT09eDeQD/gYoGp6ef+X23/7+Cvj3w34X1zxUs40W0NyYMeZ84XGc+v0rWX4UfEBTxo/H/Xwn+NTzPse7V4UwVCXJVxaUl0Z9Xf2jYf8AP5b/APfwU06npw63tv8A9/BXyrJ8LfiBs+XRjn/r4T/GoV+FfxCzltDP/gQn+NO77GS4ay//AKDIn1gdS0/GTeQf99irEUscqh43DqeQQeDXxb4i0HVvDk62msW/kTPHvVd4PH4V9T/CDn4e6KQSf9GGaUXdnnZ1kNPLqEK1OrzqT7HX0UlLVHzYUUUUAHWiiigAoooqQCijj1oqgCiiigAooooAKRulLSN0oA8S/apBOkaQB3uW/wDQat/sxkHwrqBA6XX9BVX9qY40fST/ANPDf+g1L+y6d3hbVPa7/oKlP3j7mom+GI/4v1IPFfxvfRfEN7pS+Hlm+yymPf8Aacbsd8beKz1/aAlC7j4ZX6fav/sa8t+JKFfiDrbHobt/51gHlcClKo07H1WC4VyyrhoTlDVpdWfU/wAJPiKfHc99HJpa2X2bbyJt+7OfYY6V4z8f4UHxO1Fx18qPj/gFdZ+ylGVvNaOOoj/rXI/tAzbfidqK8f6uP/0AUN6Hj5Xg6WEz6tRoq0VF/ofS3gpj/wAIppZ7G0j/APQRWJ8VPGv/AAhWnW17/Z/20zy+Xt83ZjgnPQ+lbXgr/kUdJ/69I/8A0EVB428OaD4ktILfXoPNgik3r+8KYbBHb61fQ+Ep+xWNvWjeN3dI+XviX4t/4S3XU1Y2X2QpCIxHv3jgk5PArvfAfwhm1C00XxJ/bojV/KufJ+z5wMhtuc/riuO+M2gaPoPi5bDRYvKtDbCQjzC2WJOeTX0h8MY9nw/0NOws4/8A0EVEF7zuffZ5mTweV0HgW4xldWe9rHHftMQl/h4qjgfbIhn8TWR+yvEI9N1sDH+uj/8AQTW3+0yXT4dhkVmxeRdBnua8I8KeLvEXh+KWHRruS189gXxEGyR9QabdmcmU4KpmGQyw9OSTcuvyPYvGfwgbU/FF/wCJE14Q+bKJvJ+z527QOM7vasCfx23xTjh8D/2eNMN4eLoTeZs2fN93AznHrXKQ/EnxzJKIbjWnZHYK6mBBkE4Pb0Ne8eFfhl4S0HUYNV0/T3jvIwSrmZiBkYPBOKas3oY472mWUo/X3zTS/dtdLd+/QqfCL4b/APCCtfyNqn243ez/AJY7Nu3PufWvQQoByODTkGF4FeX/ABT1fxjpt9cyaPO0dpHCGUCENg4OeTQ2lsfKp182xTc5LmfV6Hc+MdFGv+GNQ0cTi3a7gaLzdu7bkdcZ5r5s+JHwvbwPpkF8+rm+82Xy9vkhAOM5zk19OeH5pbnRrSedt0ksKM59SQDVTxb4Y0jxNZx22sW5uIon8xFDFcHGO1DV0dmTZ3XyqtyKXuX1Xc8//ZjZj4GuVYni/kHfsFr0nX9P/tXRrvTxJ5TXMLxB8Z27hjOK8C+JutX/AMOPEKaB4SnOn2DwLcNGFDkuxIJy2TnAFe2+CdWbUfCul3V5cRvdzW0bSngEuVGePrQmtjXO8LX9osyivdqO67/M8ln/AGfpGT/kZQD/ANev/wBlXnvxA8Ff8ITq9vp7X/2wyw+ZvMezHzYxjNe8/HXxDq/h7wit3pFwbed7hY94QNwfwrjfhvp1j8RtLm1TxsDe3dvKYYpC3lYTAOPlwDyTQ4rZHv5VneYQorGYmpzUk7WVrnpXwlA/4V3onf8A0Va539pT/kmVztGCZ4v/AEKu/wBCsLPS9JtrDTlCWsKBYhu3YX61wn7RoB+G1zn/AJ7xf+hUNWR8xllVVc2hUWznf8TiP2S9xm14MOB5X/s1dR48+Lr+GfEl3o66Itz9n2/vPtG3dkZ6beKwf2VUCSa6R38r+tcJ8dpD/wALQ1Re3yf+giou1G59Z/Z9DMOIa1Osrq1/yOzHx/m38+Ghj/r6/wDsa7b4XfEtvGerXFg2krZ+TD5m8Tb88gYxtFfLjLkg4Fes/swO3/CZaivH/Hp/7MKIzbdmd2e8N4DC4CpWpQtJLTVkP7TrH/hN7VRgD7GP/QjXt3weAHw50U9zbLXif7Tag+OLU8/8eY/9CNe2/CH/AJJzov8A17LVpanz+cq2R4S3mdZ3paKKZ8SFFFFABRRRQAhooPSikIMUtFFMYUUUUAFFFFABSHpS0hOAaAPEf2q8/wBjaSB/z8N/6DVr9l6Ip4V1LPBa7P8A6CKg/alI/snSB63LD81ri/hn8SE8F6PPaNpcl5503mZWULjjGORUN2kfoeHwlfGcORpUI3lzfqQ/ED4feNNQ8Z6peWWhTzW01wzxusiAMD9TWVD8LfHOzLeH58/9dI//AIqvRIvj5ERn/hHJh/28D/CiT9oCJSQPDkx/7eB/hSag92d9HF8RUqcaUaCtFW/rU1/2f/C+ueHJdTfWNOe084IIyzqd2M+h968l/aFDN8UtSx/zzjx/3wK9Bl+P0QJx4cmwf+ngf4V5b4612LxR4mudaFsbYzKo8tm3EYGKbceXQeSYLMVmVTGYunbmi0fUfhzULfSvh/YX99IIreCxR5HP8I2ivMvi7qtt8RNJtdN8HTHUry3m82SOJthVMYzyRxmuv8ZA/wDCjbjb/wBAtf8A0EV5Z+zEznxtfBuQLLoT/tCqbvZHzmW4KCp1sxXxU5aLo/U5j/hWnjxYyx0C6c4I5lQ/+zV7d4K8f+GtJ0jSvDOoal5GqW0UdrNblCSsoGCuRx1qf4lfE6Hwdq8enPpMt00kIk3iUKBkkf0rzy4+H11fO3xHGpJHBKf7UFoIiXH8WzdnH40RUVsehWxFTNsPF5ivZw+w11fY+hpoIbhds0ayLkHBGRURsrXkC2iAHYIK85+G3xVh8Xa7Ho66PNaMYTJvaYN0xxx9a0fid8RofBN3aW8unS3huI3cFJAoGCB3+tVc+SeWY2GIWG5XzPpc8n+JXgfxVcePtS1Gw0WV7Ezo6yqyhSoC5OPwNeyeGfiN4R16/h0zTdVE93IvyRhSMkDnnFW9D1tPE/gdNaWBoBdQO4iZgxXGR1/Cvnj4ER7PiZpQ7fvfw+Q1F7M+ljCWa4Kp9Z0lh1ZW/X7j6uXO3JNZviSJ5tIu4ooxI7xMqj3xXN/E3x0ngqOxMli92LouBtcLt249frWl4F8SJ4s8KR6ytubYSFx5bNuxtJHWq0bsfKRwVenSjiXH3G7J+ZkeEfiD4VnNjokWqK18QsAj8t+XAwRnGOxroPF3ifR/C9pFc6zeLbQyvsUlScnr29q+XfADmL4taap76q3/AKE1es/tSoH8KaYc9LzP/jhpc2lz6LF5BQpZjQw/M7VFdnJfFLTL74h+IF1zwfZyatYC2SBpY2C4dSSRhiD0IrN8E/DrxxbeKdLurvRbuC3iuo2kZplwFB54DdK9L/ZmZf8AhArlsdL6T/0FaanxcQeNR4bGjzZF6LTzjKMfe25xSUb6npSzPH0fa5dhoKUKaau97dzvfF2vaL4c0tLzXJo4rYuEUuhYbvwr52+M/ifRfEPiC0m0C8DwRwFWaMFMNk/SvTv2mFEvgaBcc/bEP6GvJfhr8NLnxlp91eRaqlmLaYR7Wh3Z4B/vUSbvYXDOEwVDDPMMTNqztbprsfRHwm3f8K70PJLE2qZJJzWB+0ccfDW5P/TxF/6FXMaL8TYvCM1v4KbS5Lt7CRLQ3AlChjkDdt/Guk/aJPm/DKdgOs8Jx/wIcU3tY8bD4SrQzalUqKynO681c5P9laQu2ugdf3f/ALNWR8YfAHizVvHt/qem6PJc20uzY6yKAcD3IrC+EnjZPAxvWbTnvPtez7sgXGM+3vXeXHx7iVcf8I5Mf+3gf4VC5bas+mxeFzXC5xUxWEp8yZ5xB8MfHLAhvD04P/XWP/4qvRvgL4M8ReHfE97eavpr2sMlsEVmdTk5z2NRxfH+IH/kW5v/AAJH+FTN8e4cZHhybnn/AI+B/hTXL3Ix9biDGUJUJ0Vyy9P8zlv2mm/4ru2H/TmP5mvb/hB/yTnRT/07LXzP8T/FS+M9ej1SOzktvLhEexn3Z5z/AFr6X+D/APyTnRc/8+y047s4eIqFTD5RhaVVWkrnXUUUVR8GFFFFABRRRQAUUUUhhRRRTEFFFFABRRRQAUh6ZpaRunNAjl/Hng3RvF9tbwaw1wqW7l08qTYc4xXJN8EfBko+WTUf/An/AOtVP9pi+u7PR9La0up7cmdtxikKEjb3xWP8BfGum6do97D4g11UlNySn2mYlsYHTPal7vU+twmGzKllqxWGqPlv8KudMPgf4MVdofUj/wBvH/1qi/4UX4KfLCTUvwuf/rVvaz4/8KXGnT21pr1pJczRskSRyfMzEHAHvnFeb/CXSvGtt44tbjVbbV0sgrbmmkJTpxxk0tL2SChWzSVGdWpXlBpaJ3V/Q6xvgh4K8vDSaiM/9PP/ANao0+CPghGx5upn6XeP6Vz/AO07f3tjf6KLW8ntlZZCwikK56en1rzOw0zxzq1qt3pya3dW7HCyJOxB/wDHqG0tEj1MDhcyxODWKnjOWMu7Pqq80OxvfDTaDN5n2R4BCfm+bbjHX8K8m8b6TY/Cizj1rwo7Ld3MnkObtzKoXBPTj0ruPFkt5YfBy5kkeaG5h09cncQ4YAd/XNeV/s/ztrviy7tdWke/hW13KlyxkCndjIDZGetD8jy8poVY0auJlLmpQfvR/mNfwTodl8WrCXXvFUkv2uBzbp9lby1Kjnkc+tYs/jHWbPX38BRS239jpcjTVBTMvlZ2/ez1wfSr/wAZfDXiZfF8Z8Ladfx6f9nG5bIlIw+STwCOeld62jQWnwqNzd2ESajHpheWR4x5okEfJLdd2e/rRZnoVcVRjGNR2lCfww/59s43xz4asfhbpcfibwtJMdREi2+bl/MXa554GPSo/A+mj4uQ3F94weRpdOYRRG0YxDa4ycjnJ4ryPS/7b1+6FjDJfai5XzPJ8wv0xzgn3r3v9nTRtX0ix1ePVNOuLLzpYzGJQBuAUjsaad3dHbm2HeW4FznUUq+jUvtWf49zgNd8b654M1i/8GaNNbrpmnt5ECyx75CCobls89a4Pw/rl5oGsRarprRfaYd2wumQc/jX1xrnh7SJre7u5NMtGndGZpGiBYnHr+FfGSAgksD1rOpdO9z0uF8VhcxoTh7K2i5n/M9dz2/wPKfi613F4wk+XTdpgNqTEfnznPJz90V7F4O0DT/DehR6Rpxla1QsVMjbiSxycmvkTRtP8RXxk/4R+HUZdmPOFqSPpnGPevoH4U+JLDw54NttL8U6oLPUo3cyRXch8xQWO3Ofarg9Ls8LijK50vdw87xurQXTzsaen/CTwvY+IIdatze/a4Z/PXdNld2fTHvXO/tTr/xSemIP+fz/ANkNeg2fjnwpe3sFnaa5ZTTzMFjRJMlj6CvOv2q9x8K6Vg9bw/8AoBqpK6PHyeWKqZrh1iW730v2PIPB/wARfEPhTT30vSri0W3eVpGEseTkjnv6YrR8FXX9pfEfT9SvGQzXF+sr7eBuLZr0v9nLQ9M1DwNcS39hbXEgvZFDSRBjgKvc1454wP2Lxnq0dufJEV7J5fl/LtweMVlJNW1P0ChiMPjcZicNSpKM7NOXc+qvGXhrSvFOlrp+pvL5IkEimKTacj/9deP+OdXm+El7FpHhV41t7tfPl+1fvGLZ28Hj0FeYafceJ9YvPselXGq3c4G4xwzuSB69a93+Cfhu9fQbseLNKklufO/dG+USNt29iSSBmtLuWx8xWy7+w4L6zUVSG/Jtv1+R4Kt/Prfi2PUbl4zcXF3G8mzgZ3CvrbxH4f0vxVoP9kai8ht22OfKfDZXnrUWqeFtFj0u5az0ayS4ETGMxwKGDY4wcda8k+DuneNrXx9bPrNtrEdkI5QzXEhKZxxxmhLl0OTH4+GbwVei1T9ktFfV+h2R+CngxRhpNRH/AG8f/WqH/hSHgyQ7hJqWOx+0/wD1q5n9p+/1C01PRksr65tw6SbhFMUzgj0rb+DPjfQtP8D2lvrniC3S8BbeLibL9e5NHuolrOFgIY2nWlLm0sr3L4+BfgzH+s1I/W4/+tSf8KM8G/8APTUv/Aj/AOtXTH4j+CkXnxHYY9fMpE+JPgp/u+I9P/7+UXief9czz+af4nMj4F+DEB+fUj7G5/8ArV6H4c0m20TSbbS7MP8AZ7dAib2ycfWsVfiH4MI/5GLTz/21ro9OvbW/tY7qzmSaGQbkdTkMKFboefjsTj6qSxTk10vctUUUUzzQooooAKKKKAEopaKBoKKKKBBRRRQAUUUUAFIelLSHpxQB4j+1WD/Y2kkc4uWz/wB815t8N/h1qfjDTp7+zvLaBIH8thKpyTgc8V6d+1IVGj6ST0+0MBk99pqX9mYx/wDCK34DA5uzg/8AARUNXdj9FweZVcDw9GdF2lzfqeI3Gnz6X42h0yVkkktb5Iyy5wSGHPNfV3ijX4PDHhh9WuYHuFhCjahAJyQO9c3e/Cnwnd+Im1uZrxrp5xOcT/LuznpjpXWeKdE0/wAQ6JLpF+0gt5cbjG21uDkc1ShY8fOs4w+ZSw7mnaPxf8A8V8QGb413cZ0WL+zTpikMbk7g+70x6YrQ0XxjB8LLRfCGq2U19c22ZGmgwEO/5uh5qHxvt+E0tv8A8IgQG1Hd55ucy/d6Y6Y61d8KeE9J+I+hjxV4jeZtQnLI/kSeWmFOB8v0o626no1JUXh06if1X7K+1fz/ABOx+KF2uofCHVL2NWVZrESBT1G7BwcV8/fCLxZB4L16fUbm0lullh8oLGQCDnPeuhsfG2t614ki+H93Pbf2PNObF1WPEnlqSB82eDgCvSx8EfBpXBGoDngfaTSabd0Xh6uFybCVMHjk2qmqt2Oq+H3iu28YaQ+o29pJahJDGUkIJz68VJ8QgT4J1lU6/Y5R/wCOmvGvGmv6h8KdZXw54VaIWksQnf7SnmMWJI65HHFZFn8UfF2u3sWkalLYvZ30i286pBhijnacHPHBp82tjzo8N16kljcPZUt1d62Iv2boSfiLC7DP+hyZP5V9RogU8AY+lcV4L+G3hvwvqaappaXYn8sp88xYYOO34V25OBxRGLSseZxFmdLMcX7ale1ktfIr30TT20sKEKXUrn6ivn6b4D66ykLq9jnPeNq+hTKoODgGl3gdSAPWm4p7nLlub4vLrvDu1zwDQYpfgrJK+tAal/apAiFt8pTy+ud3ru/Sm6x4MvvidcP4x0u8t7G3uxtEM6EupQbeoPTir37U2x/7CIcYBm/D7ted+HPiV4o8OaOmj6bJaLbR7iPNhy3Jyec1DaTsfeYPD4vF4aOZUGvbvdvRWWm23QwPC+qDQPGVnfzoZxp92WZUwN21iDXset6vH8ZLaLRdMtn024s2+0s9wQysPukDHfmtfS/gv4SvbaPULr7f5twomcLPgBmGTjj1NN1LRtC+F9zDq2lPIjXWbeQXEm8bfvY+uRTs+pzZjnODx9WM6Cft47PoZ+ja9H8IbJvDWpW0mo3Mrm6EluQqgNxjnnPy1yXiX4aaxrNne+Nor+1js7mJ79YWU7wpG7HpXoeneHtA+JLPruqtO8iubZPs8mxdi9Px5PNdZ4vsYNJ+GOo2FqrCC3054o9xyQAmBzTtfc86nmzweJjKjdVpNKbez16HzN8LfE9v4P8AFH9rXNtLcxm3aPbGwB5I55+n617FH8dtG24GjXo+jIf6187WoDIG3A4HY9alEio4V2xnuTj/ADxWUZNaH3mZcP4HMZ+3q7276H2t4b1eLXNBtNWiiaOO6iEgV+oB9az/AB74ltvCegSazc20lxGjKmyMgMSTjvWN4GvvsvwfsLu3ZTJFp3mKCMjIUkV5b4P8W6v8TdYi8MeJZIDp06vI4t1Mb5QAjBB6ZrY/LMNlHtKtSo1+7pt83e3kXdUWT413kdxowGmHTFKsLr5t+/kEbfpWde/AfxEFLnWdPwoyfkatXxiR8I7m2i8IMF/tAM05ucynK8DHTFcjf/GnxtI7IbnThlcY8j1/4FWbUW9dz7DA080lTUssko0OnNa/mcjoOkzarr0WhJLGssk5gEhBK5BIzXp0HwG8QKAV1fTv+/bV5XpepXWnazHrFsVFzHMZlLDK7j7V6Avxo8arAC09gABx/o+P6+tRHl6nvZxSzj2kZYOSUba37nM/EHwtd+DdUj068uIbh5Yt4MYI7+9fTHwgIPw80Ujj/RhXyv4v8U6p4rv0vtVeB5kTy1Ma7Rjr0r6o+D2f+FdaKCMYtlrWG7PmeL4V45bh/rDTnd3aOwoooqj85CiiigAooooASilopAFFFFMAooooAKKKKACkNLSHpQFzA8Y3vhqxtYZPEctlHCX/AHZuQCM+2e9eI/Exb7XdUhl+HsU91YRxbJm0xtqCTP8AFtI5xiui/ank2aJpPobhv/QaX9ls48M6oW5/0vP/AI6Kl6ux9pl+H+oZdHM4+8725Xt2PLf7D+JVnE89za+II4kBZmM7bQBzk/NXNvrutvJj+2NQx/18v/jXvvxA+LGmWrapoDaXdPKm+AyBl25IIz+teF+CvD114l16DSbWaOGWYHDSDI4Ge1RLR2R9fk+JdbDzxGNoxhFap26dynfald3Ua/a7uefb082Utj8zWhoemeNr3TxNotrrE1nkhWt3IjznnofWvQJPgH4jZgf7X03Hsr1q6V4vtvhRYjwfqNlLf3MJaR5oMBDv5GMnPemlbWQYvPcNVo+yy6KqS7W0t3Ow8Oav8PdNsbJr280iDUoY181nVfMWQDDZOM5zmuu0LxX4d1y5ktdI1e1vJY13MkTBiB614h/wqDXtaEmr2+o2EUV4xuERw25Q53YOB15rsPg58NdW8G+ILvUNRvbWeOa38pREGyDnOea0V+p8RmGEy10ZVFXbqL7L79jm/j54T8Q6x44hvNL0i6vIfsqpvjAI3Akkdfeux8FXPgiw0jTNL1Q6RFq8MccUsciJ5qTDHB9816dgEdRXiOofCXXbn4gS+IE1OzFs9/8AaRGVbdt3Zx9eKlqzuRhsyhjcKsJip8kaadmt2z1zW9a0zQrE3uq3kVrAGC+Y5wMnpUXh/wASaN4gjkfRtQgvViOJDGc4yMiuG/aRH/Fugn/T5EB+ZrE/ZYjC6ZrpOOJov/QTVJ6nJTymjPKZY5yfMna3zR598T9V1hfijq0EWp3scSXUahEnYKBtXjAPvXtvx1vLix+F93NbXEsEoMQ3xuVblwDyK8H+K0wX4q6uFHW8j/8AQUr6I+J/hy68XeCJ9IsriKCaXYVeQEgbSD2qYvVnv5tCjRWAnJJK13+G58m3Gp3186m9vbm5252+bKXxnr1PtX0d8B9E0q7+Hlnc3NhbTStNL8zxgn7xrgR8A/EIX5dY07Pur17N8LvD934T8HQ6RezRTzQs7F4wdpyxPelGLTuzr4oznBYjBxpYOet9loWPiLDfnwJqcGjxym7NsywpDw5bHG33rxT4Zx6jpHiKW4+IAurTT2gKRnU2JjaTIIA3E84B7V3fh/4xaZrPia30RNJu43muDAJGdduQTz+lUf2ogB4T0+RcBhedR/uGq3VzxMshXoVFl9aHL7V79V6HA/GLXrT/AISVH8L6kRZC1UEWkrIm7c2eBgV6z4B8a+Gb7wvpOk32t2s97JbxwyxSPuZ3K4IOeprxHwH8OtZ8ZaTJqNle2kMUcrREShs5A9vrWZYxDwz4yT7UROdNvR5nln7+xu2alStqz6rGZPgcZR+pUpt1KV30u35s9w+OHhFZ/CsaeHtDjluBcKWW2hUNtwee3HSuV+FCaL4Y027t/HlpaaddzzFoI76Nd5TaBkde+a3P+F86OAEGiXv/AH2n+NYXiXQ7z4x3EWu6LJFpsNqv2Z47nJYnO7I2+xp6bniYWnjKOG+q49OFJu/N18jgfEWsvN8QLo2GqSDSReKY1inYRCPIzheBjGa9a8d3XhvUvDEtr4JNnLrDlDGmngLMVBy2NuD9a8N1bSZtD1i60ueRZJbWQxsyDCnFavw78TQ+FfFUGrz28lzHHGymNCATkEd6lS11Pqsdk0K1CnXwrbcErJbS9TM8T2viOynh/t631CBn3GL7SzHPrjP4V758ENC0jUPhpaXV1ptrNLmT53hUnhj3Irmdahf40TxTaQBpv9mD5xdDdv39MbfTFep/DTw3deFvBcGiXVxHNNHvy6AheST3qktbo+cz/OFPAQpSXJVUtYroj5XurKa816ezsYGlme4dI44xyTuPAH0r1L4E+DdTt/EF63iLQJYrY24CG5iGC273zWh4Z+EGuaf41g1ufUrJreK8M+xVbcRkn+telfELxda+DNKhvrq1luFkk8sCMgEHGc80oxtqys44hnioRwWC97mS73ueQfHDwLq1z4tgn0DQJZbT7MFP2aMABsn6dsV7R8M7W5sfBGk2d3bvBNFAFeNxgqfeoPh74ts/GWkyX9vaywLFL5ZWQgnOAe31rqE4PHStLLc+VzLMsTVowwdeNvZ3XmSUUUUjxAooooAKKKKACikopDFooopiCiiigAooooAKQ9KWkbpQBynxF8GaR4ysYLbVXmVYHLp5b7eSMc0vgbwnpHg/TZ7TS2lKSuZHMj7jnGK4P9qC/vbLR9KFndTwF7hgxikKk8e1eDxa1rBUhtW1A/Wduv50nJRPt8r4fxmY5cnGtaDbtH0NH4izeZ4+1pWI/wCPpsZroPgPsHxK04ZBwsnA5xxXp3gPVPh+/hvTY9UuNIl1N4kWUTbWkLn1zyTXfy23hrQYBqsttYWCRj/X7FXbnjrU8q5uY7Mw4jnDDPAOi1dcq8+hsu6pwWAz0zXC+Mfht4Y8R6xLq2om4Fy6AN5c20cDA4rivjLe3niq505/Bd3cX624f7T9hcnbnG3OD9a82utF+JAOEsvEHT1f/Gq5r9DzcnySpyKtHEKlLZp6M7Lwz8TPESePLHwxG1stgLz7KB5WWKKSBzn2r0f4zeKdU8K6FaXWktCkkswRjKu4YwfevnbwCUsPHmmXWoyeQLa8DTtMcFcZznPvX0te+Nfh7qUSxXms6TcqvIErKwB/Gpi76Hbn+X0cHjaM6VHniopuy3Z4fJ8aPG8chzcWJHb/AEf/AOvXvNlrt43wwj8QP5ZvTp32gkLhd+zPT0zXz18arzQLzxYh8PPavaC3HNuBtDZOen4V6rY+LfDCfB9NMOsWgvf7J8nyTIN2/ZjFCla9zXO8BRqYbD1aGH5XJ6pLp5nj3ir4keIvE+mDTdVltjbmRZMJGFO4GvVP2W1zpeuEngzRdP8AdNcF8ANMtL3x/HBdwRzxfZJDsdQRkbfWvp3T9PstOjZbK1ht1Y/MI1C5x0pRX2g4qx1DCUnltGny3s7o4LXfhH4X1jxDc63dG8FzNKJH2zkAMMY4/Ctb4p67e+F/BNxqOmbFnjZFUyLuGCwFSab9nur3WJLm4I8m8ZQS5AUbVNMvPGHge7ia0v8AWNMmjzykrgjI6cVpdNHyvNiKlSCqJ1Iw6fceJ3Xxk8aAZjmsCe37j/69e1fCXW9Q8SeBLbVdVMb3MxkDFFwOGIHH0ry34y2umeIH01fA9pFqDQmT7T9gjDbMgbd2Pxrqvhf4l0Twp4HttH8Q6hBpupQl2e2ncK67mJGR7ioTaerPos2o4bEYCnPC0eSd9V9q3p2PB4b+fRPFMt/ZlfPtbyR493IyHNeneB9WvPirqcugeKir21vF9pjNvmNg2dvJB5GDXkTx3Goa9PDaxtPLcXL+SiDJfLnGK9V+DFpc+D/FM+oeJoH0i1ltvKSa7XYrPuztGe+BUwutz6jPaVCGDU9Pbcq5e/yI/HWtah8Kta/4RrwtNDFZSxC5cXA8xy7Eg8nthRXY+Hfhn4c8SaJa69qn2s3uoRi4n2zFV3uMnA7Cun1PxF8PL1zdXmo6LcyhdodyrHFePR/8JPF47i1SGPUl0Fb9ZRMhP2cW+4fMD027a0bR8pRq1sTR/d3pVEryk9HPyPR/+FH+DfMDYvyf+vg1yvjzV7n4W3sGh+GjHFbXCGZ/tH7xmbOOCTx0r1OLx/4M27h4isDn/pqKs2cnhXxTuvLcafqohPlmTAfaeuKGk0eVSzPGU582OjKcF0d7eW55/wCG/hxoHjDQ7XxHqv2o32oxiacxTFULH0FXG+B3g0Almvx2/wCPgivSiltptgRGsdvbwpkAcKqj+Qry/wCK/iqz13wnLp3hHVhfarJIhWKykzLtDZOMewNVZWKwmY5liq6hRqSjFv5RXn2Rz/jFl+Es1vD4TIT+0ATOblvMyVxjGTx1NelfDHXb3XfBFtqupPCbqTfnYuBwT/hXmnwlZNN+3L8RFNu0uz7MNUPJ6htu78M1h/EK21+98Tz3nhODUJ9FIXyWss+SOOcY4x1rO9tj062Bhi39WqNcy1dR7S8rmj4d+Knim++Idpo01xZtay3hhIEQB25YfyFdN+084/4RTT16Zuuc8fw1t6Lrfw7htbSae90aG/jRfMZiodXA5yfXOa6K11bwn4mkNnFeafqjRfP5YKvt7ZqltY4quLhh8bTxNPDuMae9lv53PmHwh4+8ReFbF7LSJrdYpJDI2+MMc9O30r6l+H+p3Os+EtO1O8Kme4hDuVGBmvFPjt4N1CfxRbP4f8PzSW32f5zaw/Lu3H0r2T4Y21zZeB9ItLuCSGaO3CujjBUjsaFdaHXxPiMFi8LSxNGKU5Xb7/M6eiiimfEhRRRQAUUUUAJRRRSGhaKKKYgooooAKKKKACkNFB6UAeJftUY/snSCf+fk/wAq8AjI2ntkele//tTqzaRpI44uG6+u3iuP+Dnw90Lxfol5d6nNdJJDMUTypAo24HXI9zWUoOUj9Z4ezKjl+SxqVtrvbfcb4R+Eevaomma7Df2CW7vHOFbduABzjpivc/iJoF34g8H3GkWUkKTSbcNJnbwQT0rxG6+JXiDwnqNx4Z0trNrHT5DBCZULPtXpkg8mqd38b/GsYyn9mgA94T6fWrukrHl4vLs5zSvDEJr3dY+m6uetfB3wJqXhCS/l1C4tZjchQoizxjOc5qLx78WNL8M6/caHcaXeTzRIpLxFcHcM8ZNch8PPi7r+rvcDVDY4RQU8uMrk9+9bkPgbw/49MvifV57lLqYlGEMu1CE4HGKpWeiPNr4GdLFyrZsrp/y9+h594m+GutRaPf8Aitruz+xyBrsR5O8K5zg8YzzXKfD/AMH3/i/Wriw0+aGGSGLzCZc4K5xXQeJ/iJ4kmtr7wuWtRpsZa1A8v5tinA5z1wK2v2ZGH/Ca6htZQBZ4yMf3xUWVz6/6xmGCyurVrNcyXuenS5G3wG8Ult66hpq4925/T61wFzpVxD4jbQHlT7Sl0LVmH3d24DIr234y/EfX/DHiaPTtLNn5T24kPmR7juzjGc1Y8I/DTw/rS6f4vvri7GpXmy+kCSgJ5hw3Ax0z2pOKlojzMLn+Ow2H+s474Zp8ll1I/hJ8Mdc8K+KU1a+u7SSEQtHtjLZ5x6j2rqfib8SdP8E3lraXdjc3D3MbSAxYwACB3+td3t2Jxk4FfPX7UbKfEejhxn/R5P8A0Ja10SPmMtm89zSMcXrddNNjqfC1rrOtadqPiS1aKOw1VmuYYpGIkjG3BBGMdvWvG/DWkS+Jddg0qzaOOe4LFWk+7wCTWl4e+JviPR9FttDszafY0xEA0RLbWPPOfeu68YeFNL+HGhjxfoFxcS6hbFBGJ5N6fOQp447E1k4qWqPqaSxGVTnRmlzVNKfy7/gU9KMnwZlmm1yIX39qFRF9lP3dmc53Y/vVUufBWqfE7UJPGelXFtaWl9gLFcg+YpTKHO3jtxXFeMvGur+MVtv7XFsDb7jF5Sbeo56n2r3/AOAOP+FX2O0Yw8uD/wADNNe9oc2ZrE5Xh442TtiJO0nurdNDiPB3wZ13R/Fem6tcajYPFaXCysqbskA9uK1/2nkQeFdNBwcXv/shrhdR+NfjSHUriIDTlSOZ0A8k8gMR6+1c/wCOfiHrfiuwhtdUNsEik8xfJTac4xzzQ2krI1oZXm+Kx1HFYtxsuzS0L3gj4cav4x0J9Q027soo0maLEu4HcMHsK+grfw3cJ8Nx4bMkRuBp5tt/O3dt259a+avBfxC8SeFbBtO0k2v2d5TIRLGWO44759q7nwt8X/FeoeJNM0+6/s/yri5jifbCQ20nBI5ojKNrC4iy7NsTVdS8fZxbcTm/H3w41Xwdov8AaN7dWksZkEYWLOefqKtfCD4k2Pg3S7yyutPubhrifzQ0RXA+UDufavfPHXhbTPGGkLpuqyzCFZBIDC+05HvXHRfAzwYq5F1qP43A/wAKOWzujjo8R4PGYF4fM0279F9xmTfG3RtXgfS49Kv45LoeSrNtwC3GevvWJpPhK8+F98njHVpYLu0hBQxW+d5MnA64GBXVXfwd8J6VZy6lbTXzTWqmZA04ILLyMjHtXE6B4q1b4ma9D4P8QSQJps6vIxt02ODGAVwST/Kqs29SMN9XlCf1G6o/8vL7teXyLWum4+M99HN4eSOxOlqVk+1n727kFdufSrWm+PbX4b6ePBerWM93d2ufMlt8bPm+bjPPFUfGzSfB6/t4/CU/mf2lGTcG8HmEbeBjGMVs+FfBWk/EvQP+Eu8QtcLqN0WVxbtsT5TgYBB7CnZdTap7COHjOsn9Vv7v81/P8Tidf+GGt2ejXfiiW6sjZlTcBAW37WOQOnXmtv8AZox/wmF6Sq/8emD/AN9CsHxJ8RvEl1pV54blNn9hUtbDER3bFOBzn0Fc34L8Vav4T1CW80ryRLInlsJULADOfUVk2uY976nmOMy6rQqtNv4bdtD6L+IfxO0zwfqyaXeWNzO8kIkDxlcDJxjk12XhXVYtb0Oz1WCNo0uYw4VuoH4V4z4P8P2nxYsJNe8UzyR3lvIbdfsjbFZeoyDnnmvavDul22jaRa6ZaF2gt4wiFzk49zW3Q/Oczw2FwlONGKftYt83b5GlRQRRSPECiiigAooooASig0UDQtFFFAgooooAKKKKACkpaKAKOqaZYagqLe2cFyFbKiVAwH514P8AGvw54itfEVt/wiVjew2pgBkFkCiFsnrtI5r6EfHGfWuA8e/EXTfCeqQafeWdxPJJHvDR4wOff6UOx7OS4nE08QlRhz/3XsVdA8MWcfw1jn1bS4W1IWRaZ5ogZN+08knnNeC/DCTRYfHdq+uC2FkAxk89fk+7wOeK+pLW7j8SeDxd2imNb22Yxhx93cCOa+avGfwr1zw1oc2r3l7ZywxuoKorbuTiolq0z6fhzGUqvt8PianLKbsvK9zqPixaafrNzp3/AAglrDdrEH+0DT1B25xjOMe9cLJonj+2UJBp+uxRjoqK4Wtb4PeM7LwRLfSXdjPdG5VdvlkDGM+v1r0QfHbR5CVOi3oBB6stHuvU9eUsxyx/V6dBVYR2lLr1PI/hxbGbx9pVtfRb914FlSRc565z+Ne3/Gbw7eQ6Fav4R02WG6M371rFQjFcHqRjviuTtPA1/oN+vj64ubc2FtIb5oVB8wocnHpnmtkfHzRAQp0W+IHT5l/xoW2p5+aVsTmOKp18FHnUFZpbX7Hkmp+EvHt5dLLc6Lq9wwGA8i7jj65rc8MeHfiFb67pRa01uK2iuI9ylyEVAwzxnpivR4vjrorru/sa+wenK1BP8etFjk40W94/2l/xpJJPQ6K+OzrEU/YvCK1rbbHtClgmTjpzzXg37Sfh7XdV1/SbjS9Mu7yJIJFdoY9wUllx3rtvAPxR07xXrf8AZlvYXUDmJpA0hGOMccfWrPxI+IWneD760sruxuLlrqNnUxY4AOO/fmtGtD5HK4Y7LcwioU71F0PlW8sb20uWs7qCWC5QgPGwwwPbiuhvvDnj+7tjFPp+uzwsQSsgYqe44zXf6h4F1Lxtey+NrG6traxvmE6wyg71C8EHHH8Ndv4L+K2j+ItattGjsbmOSfIV3xt4Gf6VnGNmfcY3iOrKnGpQpKco/H/df9XOY/Z78Hz276sfEOhNGD5Xki5hHP3s4z+Fe3W1lb2lr9mtII4YlBwka4A/AVxfxK+IFj4FayN3ZzXIuy+zyyBjbj1+tcjH+0DohODo1+P+BL/jWloo+NxOHzTOpvGRptqXbbTQ890fw3q1l4+hvNc0S4i0qK/aS4mnixGItzHJ56dK9nm1f4VqoJm0HHb5V/wrhPGvxh0nX/C2oaTDpN2kl1A0SuzLhSR1614vMoCgHAwO4rO6jsfX0MnxWcRU8ZzUnHRJdV3O6+M8+gXHixZ9B+yNZ/ZlB+zqNu7Jz079Pyr0PTNS8HyfDuC2sjph11rAJF5YXzvPKcY4znNeaeA/hxrPjHR5L/Tru0gijmaIrLnORg9vrXbeE/gv4g0zX9P1G41GwaO3uY5mVFYkhTmqSe9iM0ll1OhHDTr+/R/HyZxFzpHxJZV223iEEjpub/GsrVbjxjo6pDqV5q9pI43KJJnBI6etfUnjzxVaeENGTUr21knjeVYgsfXJz6/SvKdf0m5+MMsWraK0dhHaA28iXQJJOd2QV9jUyiYZZn3tbVMTQjGl1lbqcLoMXje6S3vT/bU1kWVmkZ2MZTPJOT0x1r0f4iT+G9Q8Kvb+CjavrfmIVFgAJiM/NjHOMZr0bw54cn03wDB4ekmje4jtDCZFGFJwRmvJtF8GX3wuvR4t1ia2u7aEGIx24Icl+B14q0rHnrM8Pj6znG0ZQfuRW0/U8n8U2PiK1khOvJqKMwPl/ayxPvjNfSf7PQUfDGxYnnfJn/vo1438YfGNj40lsZLK0mtxbI+4SEEnJ9q9i/Z9jY/C+1VWwS8oz6fMamL1PQ4mq1auUU5VoKEnLYyvidf+BZfCOrxWEmknUChCBAu8sDz269a+ftP0vUtTuHh0qyuLyRF3MkKbiB6/nXo/j34U65pFjqWvy39k9vGzylF3biC2fpWF8H/F1p4V1m7vbu0luBPAIwqEArznvSa/mPRyTlw2X1KmBl7WWmnnoVrTw34/gtylppuuW6E52xhlGfwNfTvw1S/i8G6XFqYmW8WACUTffz71F8PfFdn4u0p760tpYFSQxlXx1GP8a6dQN3AxWkVZHwmfZxWx0vZVqSjJPW25JRRRQfOhQOTRRQAUUUUAJRS0UDQUUUUCCiiigAooooAKSlpDyMGgBkzALya4vxp8PdC8W6hFf38lyJI49g8mTaMZz0xWF+0HB4huNK00+H4795VmYyC13Zxg4zjtU3wDi8QQeH74a/FfRym5zGLrdu24HTPajyPZoYWeGwv16lVSle1up132SPw74Se108syWdu3leZz0BxmvDvDfi/VviRrEXhXxD9nWxucs/kLtfK8jBOeK9quPFnhddQfTZtZshcbvLeFnGcnjBH51g/FPQEh8GXknhrSlTUDt8s2ce2T7wzyuD0zQ/I6csrxotwrQ9+b92T6eZ498a/B2k+EZdOTSnmcXAfeZWDcjHt71v8Awj+Gfh/xL4Th1jU5bqO4kd1IjkCrgHA4xR8J4v7Oub4/ERPJD7fsv9qHOf720PnHasv4lwa5feI5p/BcV/JoxVRE2nlhDkDnG0gdc1CjZ3Z9ZLFYqtD+z/bWa19pfR+X4/ge+aroVlf+F5fD7vJ9nlg8gkEb9uMdfwrgI/gP4SGD9o1L/v8AD/CvI/hnqWtyfEHSbe61K/IF2EkjknY465BBNfWsQwASc57mq0kfM5jTx2QT9nTrfHrofJ3xh8Paf4O8RR6Xp0kxha3Eh81snJJH9BXY2fwv8OXHw6i8RyXF59sew+07TINu7bnGMV7hq2g6TqU3n3mm2lxIFwHkiDH9RXzd4x0HxsvibV4LDT9a/s83LrAkYfyvL6AKBxip5bao9vLs6r5nThQ9r7OUNW2/i8jkvCniPUfC+rJqWliL7QIzH+8XKgHHb8K9Z8G2UPxbjnv/ABXI8c1gwigNqfLBVhk5znngV5Jf+G9e0y1+1anpF5aQbgu+SPaMnoOan0Sz8U3VvMfD8OpSIrATG13cHtnHtUxbvZn1OaYKhi6P1ihNRntz328r/gfVemaPZ6F4R/sixZ2t7aB1j3nce55P418rfD3ULjSfFlhd2yoZll2gMM9eD/Wve/hp4q0nTfBtjpniXV4LfVIFZLmC7l/eKcnGc+xFXTr/AML4ZhIt5oaupyCFQVo0j4TLcZWy/wCsUZ0XU5+uvnqReJvCem+PmhTXHlj+yDdH5DbPvdc/kKym+BPhAx5W41MHHaYY/lWT8XNRn8Rrpx8CXM175DSG6GnuflyBt3bT7Gu++EEWq2/gW1h1mO5W7DSbhOSXxuOOTR12MKuIx2CwkalKs4K/wX1XyPPvGHwj8NaD4U1LU7W5vWnt7dpEDyggkDPIxXC/CLwtpvjHXrnTtRecQxW+9TE+OdwFXrKy8XWfjuO81631ZNDS+ZrlrkuYRDluWB424Nex6N4p+HFhIZNP1LRraRuGMe1SR+FLlV7s9utmWPweFlSVR1ZTSalHXl8jZ8EeEtO8IaQ+naW0xheVpT5rZO4//qry1fit4gX4inQClp9lGpC1H7v5tu/b1r0+Tx74Oxt/4SLTgT/02FfNUbR3fxkiurWVJYZdZV0ZTkMDKKcmeZkOAeMnXq42Db5W7tdT6b8Z+F7HxZpCWGpmVYg4kBibByP/ANdeO+N9avfhHfw6F4XCNBdRG5kNyN7bs46jHpXuOs6zpuiWK3Oq3kNpETtDSNgE+lfNX7QmsabrnjCyutKvYbyFLXazRNuwd3SibsTwrRqYrEqhWTdHV26XLuk/GvxjNqltBMtgEklVGxCQcEgete++KvD9n4q0A6dqBlELlXJibacjnrXx9oSB9Zszx/x8R/8AoYr7agwLZB/siiDujq4xwdDLsRReFjyNLp3PME+CfhFXyZtRz7zD/Cuz8NaNp/hXw+mm2ErGCEMy+a2TknvXC/Hiy8S3Nzph0GLUZFAfzfspYY6YzivJdR0b4jtjFnr5X13Pj+dDduhhhsHXzWhCWJxas3s3sdND4/1zxhr3/CJaqtr/AGdd3LW8vlph9uSODnrxXcQfBHwfCoZZ9R/7/j/CvDfh5Mmm+ONNuNRl8mOK6zK8hxtxnOSa9S+O3jPTtQ0Sxi8Pa8jypMTJ9lm5xt74NJSVtT1sywOJw+Np4XL5OnGSV2tr+Z6r4H8Lab4UsHsdMeVonk8w+a245/L2rpMDOa8m/Zovr298I3cl5czXDrdEbpWLHoPU16yDmrPhMzo1KOLnTqy5pJ6vuLRRRSOEKKKKACiikNABRS0UDCiiigQUUUUAFFFFABSHpS0h6UCON+J3ji08FWVrcXdlNdLcSFFEZAIIGec074c+MrTxlpNze2tpNaiGTyyshHJwD2qX4heDNK8Y2ltb6pLPGsEhdDE+05IxzXjvivV7r4T6kNC8MShra5Tz5Dc/O27OOD6cUN21Z9Ll+Aw2Pw6oUU/bt9drHI+NriOy+JeoXjR71iv/ADCAeuGB/pXsngb4uaf4m8RW+hW+mXMMkinDuVwMD2r501fUrjVtQuL+52+dcSF32jjJqfwtrl74e1qLVLEqLiHOwuuRz7Vkp6n6Fj+HaWMwUYSX7yMbLXS57B+1J8txopGPuSdP+A1h/Df4sab4X8MRaLdaVc3Eiu7F4yuDuOeM1xnjTxnrHjCS3OrvA32fITYu3rjOc/SvQfhl8LvD3ibwZDqt9Ldi4dpARFKAMA8cVSfM9Dz54HDZflMKOZJuz05e+ppeCPhlqg8VWXij7Xai1e4+1iPncAxJx6Z5FejfEnxpb+C7K2ubizmuBPJ5aiMj5eM5Oa8Sm+LPijRbmXSLVrL7PZyNAm6PLYU7RnnrgV6BoVqvxL0WEeJbkN5eJUW3+QqenPqKd10Pn8ywOJlOnice06aWlnry9Dtfh54vt/F+jSahBby24jl8vEmOT+Fcld/GDTIvGMnh06XctJHefZTKCu3duAzXDeN/EWofCvWT4f8AC7R/ZZoxcO1wN7bicdcjjiuB0K9m1HxvZ6lc7fPudQjlk29CS4zRz2OjA8NUa0auJf8ADavDXX5o90/aawnw6Vl6m8i9u5rF/ZWAk0rXCf8AntEP/HTW1+0oUm+HKLu5+2RYx+NYn7KWV07XVPQTRf8AoJqvtXMaf/JM1V/e/VHl/wAXw5+KutCP+O6UAf8AAVFdYfgX4kuVDrqVgFPT73SuZ+MBI+J2tspAZbkEZ9lWtm0+MvjNV2tJZYHHMWP61kpK+p9TL+03gsO8C0lyq9/kdR4bgk+CvnPrqrqH9qkLF9mONuwHOd3+9WiPj3pAYp/Yl7x0O5f8a8m8a+O9Z8XtbJqrW/8Aou4oY12/e4P8q5OUlVJTHtzRz2ZNLhinjYe3zBXqPV2emm34H0FqXxL07xvp0vhK0064t7jVYzbRyyFdqMwwCcHNea+O/hzqfgqwgvb+7t50nl8tRFnPQnP6V7H4I+Fvhuxm07XY5btrqIJMoM2RuxnkYqj+028beF9OAIJF7/7I1XJO12fP5dmFLDZjDC4C6pyfvX7nzs74feTkema9j+Hfwp1eWTRPEY1C1Fvvhutm1t20ENioPhF8NdB8Y+G5dR1KS7WRLl4v3Um0YAHt717VqSDwp4DnGnE/8S6ybyDJz91eM+tKEdLs9DiPiJ8/1TCO0r8r001OH/aeUnwJAO/2tOePQ15D8N/h3qfjDT7m7sru3gWGTyyJM5J2g5p3i34i6/4s0mOw1RrcxLIJB5ceDkfjVTwp4+1/whaS2mkG3SOeQO/mR5JOMeopSkmzvy3LMxwOVSo0WlUvffoZOo28vhzxW9nORK9jcgPs43bSDxmvoz4ffFew8Va3Do8Om3EDuhO92GOBn19q5G1+HOi+KPCH/CY6hcXP9o3lsbuVYpAqb8dh6cV5R4T1+98M6smqWJT7TGCq+ZkjB46UX5DLE4fD8RUJRSbrU012Vz6Z+JXxDsvBUtrHdWM921wrMPLI4x9a1fBPiK38YeGY9WtoJII5dyhH65BxXyz468Zax4xlgfVTbk24OwRpt4PWvfvgB/o3wts8gbt8hAI6/MacZXZ81mvDqy3LadSa/et2euh5n46+Eut6Vpup66+oWbW8JeYqN24gnPp715XAPXPPqK9kj8fa34q8SHwhqItRp97ctbS+WmHCZPQ568V10fwO8JRgsZ78H1aUf4VLgnsfQ4LiGeWU/Z5k7ydnGyvocB8K/iTY+CNEm0+6sLi5aWcyZQgADGO/0r6G8LavFr2iWerQRtFHcx7wjHkA15xJ8EPCDqGN1qGPRZwB/KvS/Dml2ui6Pa6XZszQW6bELHJxWsbpWZ8hxDisvxU/bYZPnk3e5p0UUUHzIUUUUAFFFFABRRRSAKKKKYBRRRQAUUUUAFI3SlpKAZ5X+0DB4juNM06Pw9HfO/nnzfsuc4x3x2rw7VfCfjq9m8+70bV7iQDAaSNmIH419L/EjxrZeDLK2u722nnE8hQCLGQce9cF/wAL+0Ldt/si/P8A3z/jUyS6n3WQY3MaGHi8LhlJL7XU8bh8EeMCefDmo/8Afk0XHgjxgB8vhzUT/wBsTXtDfHrRFTcNGv8AH/Af8abF8fNCkODo1/8A+O/41HLA97+3M/3+rHjVp4I8YtyfDmo/jCa0ItD+I9jD9ns9N12CMZwke5RknJ716vL8etChHGj335r/AI01Pjzoko3nR7/Hr8vH61ShFO9zGtmudVo/vMImvNHZab4f8O2nhi2v9b0myjkS3V7mWeJdwbHJYn3rzz4qXtnf6Xa2vw7n8+7SbdPHpn3vLx1IXtmvUfEltJ4q8BXFrYlY31C1Bj39BuAPNcP8HPhpq3hLxBc6hqN1bSpJB5aiLPXPvVWPk8vxFKnGeJr1Pfi9IPVPy9DE+F39jWWkzp8REgTVPNzEupAGTy8cfe5xnNcN4r8M67d+Jb2+0LRLp7GW5aW0kt4vlKZypXHat39pjCeObcgA/wChL/6Ea6L4dfFvSIdO0bw/Jp1486JFbbxt254XPrU6SdmfT0Z4zDUFmeHhze0WsekV5I8s1+y8Y2Omebr8OrJbbwM3RbbuPA6/WvWP2VSDpevHv50X/oJra/aaVZfh0uD1vYv5msb9lkeXpeujjHnR5/75NCjyzMcdmDx+QTqOCj72y23RxHxI8K+Kbv4lateQaJeT2b3KMsqx5QjC5P0r2jR5vhtqdzFY2K6JPdOuFiWNCxwOe1YPi/4vaRpXiG+8OPp1008MnlGRcbcsBjv71jfDr4U6/oHjOx1u7urJre33lljJ3fMMDtVaXPPxNWpiMHF4yTpOMfct9r1/Ag/aC8GTzto7eGPDrHDSCf7LAB2GM4/GvMG8C+LhF/yLepE9/wBya+yEAIGeopSq4PTApSgmcuX8Y4rBYeNCME7dXe58k22kfE1IdgtPESqBgAF+KqXvhz4h3sfl3Wla5cIpyFlV2GfxzXr+ofHfQbS7ltjpV+zxyNGfu9QSPX2rofhv8TNM8Z6tLp9rZXVvJHF5uZQuCM47U7Lue1POcyw0HiJYOKW97HL/AAN1jTvCHhabTPFFymk3zXTyLBcna5QhQGx9QfyrpvG3jbwlfeE9Xs7bXbF5prORERZBliVPSsH4tfDDV/FnisarYXFpFELdYiJc5yCTnge9canwM8TrL/x/adt/4F/hRqtEcEKeVY2qsZiK7jNu7VtEzy3StO1DUboWmm2k11PjOyJSxwO/6jvXs/wrtNB0DSLi38dWNnZ3cs2+FL+NQxTA5AOeM1ufC34Yar4W8WDVL27tZIxC0YWPOecev0rkv2n8HxhpynGfsR4/4EalKyuz3cVmsM7xccvoy9xq/Mt9DjvF3iC7bxTqNto+oz/2c05S3igkIQoegAFVJfBni+QAx+G9SKn0hNZGioG1yxXt9oj4/wCBivr7xp4jtfCHhf8Ata6hkmjQopWPGTuIHekkp6s6s2zKpksqOHwtNSlJdd30PltfA/jAJk+HNR4Gf9QazZdS8R6LcNpkt1f2DRctbmQrtzz0r6j+GvxAsPG7XiWVrcQm12bvMA53Z9PpXgfxwtsfFLVH7Ep/6CKUoqJnlud18wxU8JjaMU0m/Q+kPC2gaLHptjfpptoLoxI5m8obtxAJOfWuB/aevb+y0LS2sLya2Z7khjG5Ukbfau8utYg8P+A11a4RpIbazR2ROp+UV5PrusD4yrHpGjwmyksm+0M1yeGU8YGM1o1fY+KyilP68sVWV6UHq3qkeUweI9fVcHWtQJ7f6Q3+NfV3wrnmufAWkT3EryyvbgszHJJr5a+IHha88IalHp97NFNLJF5oMROMZx3r6f8Ag8c/DnRf+vZaUL9T3+MoYaeDo18PFKMm9UdfRRRVH50FFFFABRRRQAUUhooFcWiiigYUUUUAFFFFABSHoaWkPQ0AeKftUt/xJNJHH/Hy3X/drjfg18NdI8YaRdX2o3FzDJDcGIeUQARge1df+1V/yB9Ix/z8N/6DVn9l4keFNSP/AE9k/wDjoqLXkfodDFV8Lw3GdCTi+b9SWb4FeGXTadR1D/vtf8Kbb/AfwyhyNR1D/vpf8K8y8f8AjXxVb+NdXtbbXLyGGK5ZURHwFFYbeO/GAUY8Q3+f+utDcbnfh8oz2vRjUWJ3Vz2yb4FeGHP/AB/6hkf7Y/wrxL4n6HbeFvFt3o1k8jwxKpDSEFslQetetfs2a/rWt3mrJqmoz3YiEZXzWzjJNcH+0BEG+J+oE4wI4/8A0Gh2SDJMTmFLNamExVVy5Yv0PeDqk+j/AAnh1S3QGa205HUN0JCjrXM/B74haz4r166sNQhtUjhg8wGIEc5xXbaNHYS+ArKHUhG1m9lGJfM+7jaOteW/Fwafo2kW9x4A8q3vHm2TtpwDPs2k84ycZAqntc+SwVKhiHUw8oe/KTtJ7L1O58d/DTRPGGrpqd/dXEciRCICJgFwCT6e9crq/wAJNB8N6Tca5Z3V489hG1xEjsNhZBkZ49RXlcPiX4iohLXmuHI4ARuP0r6H8J6zpt94IsINcv7dp5bRVuUuJVDElfmDA9DSTTPQxlLMMppQgq/PDa0XfQ+dPF/xP8Q+KtHGk6nDZrAJVkBiUg5H41H4B8e6v4Shu4dLitnW5cNJ5q5wQMdq98Phv4VgkfZtEPtvX/GvIfjtp/hvT9Y0xPDcNnHE0DmT7MRjORjOKmV1qfSZXmGAxyWXRwzjGWuu10cFr2rXOqeIbnW7kL9onkErBc7QRjHH4V6Kfjb4sj2qkNgR7oe3415gsatNErAEGRQQfTNfQvxg8GeG9I+HVxe2OlWkFyGiAkVPm5YA/wA6UG9WehndTAUqmHoYilzc2i8lobHwU8dav4vfUv7US2Q2wj2+UMfe3dfyr0wOpyCeor4t0jVfEOnGZdCnvYt+PN+zgkn0zj8aut4y8awyEXGuanFIoyVdyGA/GqVRWuz5rMuDfa4mUsPOMY9F1PUPiV8H9C0zw9rHiC3u717qGKS4CswK56+lc9+zAHTxtebgRiy7/wC+K9k8em4u/hNqJ2GWSXTSSAMliVz0r5dsr3W9AmM9q17pzyDy/M2FM85xyPam9Hc6MlqYjNcsrYWrVvK9ldn2mzqRgkfnXhk/xU8SD4jDQYbey+ytqK22dh3FN4GeteXReJvHs6mW21bWZVztzHuIzx3A96+ivBPhvQW8O6Zruo6ZbDUGt47ia4mQBw+MlifXNNXZ4mIyijkSl9ZtVclZJdH5kfxp8War4S8MQ6hpaQtNJcLGRKCRgg1wvg/Rh8XbeXW/ErtBcWT/AGeNbVtilSAeQc9zWp+0ZqmnX/g22hsbuCdxdoSscgY4weeKl/ZgU/8ACM6kSrKTdYAP+4KTleVuhph6awmTPF01y1eayfWx4/q2l2+j/EKXTIHd4ra/WNC5ycBlr6e8Z+GrHxd4c/se9mkjiYo5aIgHIOR1+lfMvxLtNWT4ha1cQ2V3tF2XSRImx9QcVDp3i/xrcS7Idc1GViOFRiTx7Coi+Xc+izDKq+aUcPiqNZJxirvz7n0n8OfAGleCHum065uJftO3f5rA9P8A9deAfHqXb8TNS5zzGP8Ax2qmp+LvGtmALnWNUgZum8lcj8RXKaje32pXkl3fXElxO4+aVzyaJTUjXIsjxNLFSxdeqp8ytc+wTpVv4g8DRaVdM6w3NmiMUOD90V5b4t0iD4PWcWr+HZDNc3j+RIbk7gFAz2x6V5xp+v8AxASNI477WhEoAUKjYA7dq7b4azTa3q11b+PXmuLFIg0S6gNqB89ie+KrmvseGsqq5bzyqVVKm3dwT1Ze8KaBb/GC1k1/xHPJBc20n2ZRbHapXGe+eea9q8NaTb6Ho1ppdqztDbRiNC5ySPevnj4mXF9oPiCKz8Ay3FtpkkO9l08FkMmeSSO+K94+HUt5P4N0qbUGla6e3UyGX7xPfNaLY8fPYVPYQmp/u5O8YdYnR0UUUj5cKKKKACiiigBKKO9FJysSLRRRTKCiiigAooooAKQ9DS0h6GgDxH9qrjR9I/6+W/8AQas/svN/xSOpHH/L2f8A0EVX/apGdH0n2uGP/jtWv2YY8eFdSX1uz/IVP2j7uVv9V4r+9+p4l8SMjx/rXHW6asFhxX0B4o+CU2sa/e6pHrawi5lMgQw525981n/8KBuWUD/hIF/78f8A16zlBtn0+A4ryylhoQnOzSXRjP2VI9t1rT7uoj4/OuR/aEf/AIuXqAB58uL/ANBr2r4S/D+TwRJes+oi9NztH+r27cfjXiH7QhP/AAtLUSP+ecf/AKAKtp2PJyfFUsbn9arSd4uL8uiPdtVsLrVvgz9gsYvNuZtNRY0zjJ2ivKfhnY3Xw21efVPGUBsbO4iEMTZ3lnznGB9K938EDPhHSj0/0SP/ANBFecftRRg+GNMJ/hu+uf8AZNU3pc+dynESqYieXte7Uk7vqvQ9D8Ja9ovifTWvtIcTQq5jYlMEN+NeA/EvwL4pXX9c1hLAHT/OknEnmAfLyc4qv8NvigPBmizaaNMe7Mkpk3CTGOMY6V0d18Yv+EkgbQH0NrddQ/0Uy+du278LnGO2RSdpHsYTK8xyjGTqUKfNT7vseKwgjDDvTnYk/wBK9uh+AVyEH/FQIB/1w/8Ar1HL8ALveSPEKbR/07//AF6jllex9NDirKU9Z/gzxWH5rmHj/lov8xX09+0KxX4UXLY6SQf+hrXz9r2hjQvFlxpDTeebWdF34xuzg9K+gv2h/wDklNyP+mkH/oa04aJ3PM4hr06+PwU6b0b0+9HlPwI8V6D4ZudVfXZvL+0iLyv3ZbON2f5iud+LesWWt+Mr/UtLYtbSIgQldvRMVyuGRSwOPevTvh98JpfF3heDW/7WEAlLgRmLd91iDzn2pJ8ysexjaGBy7FSzCvNrmsvLb/gHrHgv4leFNSXTdEgvmkupUSFUMRALY/8ArVz/AO1HDGvhjS2VFX/TDzjH8Bryj4Z2wtfijo8QYEpqBQt643CvoX4teCpvG+j2llDfraGCfzNzJuzwRj9a1T54nxWMwuGybN6M4yfI/ed/M8z+DHjzwr4b8KTWOs3LR3BuXcKIi3y4GORXrHiu8t9R+GmpX1kc282nyPE2MfKVODXlH/DPt6mGHiJTggnEOOn41HrvxIGjeG7rwYdOMptbZrEz+YF3lV27sYpaxWppjsJhcyxqr5fJzbknJdjyiwmCPGXG4DqK+jP2ebmC58P3vlLgpcYJ99or5mWXaBnIwK9F+GHxLHg7S7m2Gmvd+dL5md+MfKB6e1ZQ0lc+v4nyytisA6WHjd36aH0d4rhjPh7UnZFJ+zSc4/2a+XvhHrul6B4zt9S1OXy7ZI3Vjtz1HHH1r6Mj1o+IPhpJrAhMP2uweTyzzsypr5f+HfhmTxR4jg0ZbkW7So7B9ucYGelaTeqPleF6UFg8XDEuySs/I6b49eL9E8T6hpjaLM0kcCuJP3ZUAkjFYnhrwH4o17TYdS0vTRPauTh/MAzg1N8UPALeC7yyjlvxdG6DEHZtxtNb3w5+LDeE/DkGi/2P9pERZhIsuM5P0qGlfU+mUp0cqgsoXtNXv26/ifR+kQJa6TaxyxorxxIrcDrjFecftB+GNX8RaLYw6LZfaJUuCzhSBhce9YEHx4WaVYpdDKoTyTP/APWq3qPxyt4Sv2TRnmB67nx/Sr50j4bCZLm+FxMa0aV5XvrsU/hbqlh8ONFm0rxfmzvZZjMibN+EOB/D7g17VomoWmradb6hYtvtpk3RNjGRXiMmgy/GFh4ghuRpItx9nMRG8n+LOePWvZPBuktofh2x0l5fONtFs37cbvfFUcufKjJqpJ/vm/fj0XobVFFFB82FFFFABRRRQAhooNFRIQtFFFWMKKKKACiiigApD0NLSUCPE/2qDt0bSGxx9obP/fNeU+GfGviDw5ZSW+j3q28cj72BQNk+vIr641HT7O/RUu7eKZVOQJEDY/OqY8O6IBj+y7P/AL8rUuN3c+vy7iPD4bBRwtejzpM+Z/8Ahbfjocf2qn/fhf8ACmf8Ld8dhj/xNk/78L/hX03/AMI/og4GlWf/AH6H+FH/AAj+i5/5BNn/AN+V/wAKLPudH+sWVf8AQGvvPmWX4s+OiCV1dR3/ANQv+Fcn4j1PUPEGovqmpTCa6kUBnAwDjgdK+x20DRWH/IJs/wDvyv8AhQug6QOBptoB/wBcV/wpWv1NqHFmBwzcqOFUZepzWoX91pXwfW/s5PKuINNRkbGcHaO1eYfD/Ubv4n6rPo3iyY3lpbxefGqL5ZV84zke1fQMtrBJb/ZnhRocbTGVyCPTFV7HSrCxdpLOxt7dyMEpGASKux85h80pUKdRcnvyd1L+U+WvjN4W03wt4xhsdKieO3e2WQhmLHO41z3hABfFWlDn/j8i/wDQxX2Pd6XYXsglurKCaQDAZ4wTj8ahi0LSYpRImmWqsvIYQjP8qjk1PpKPG0o4H6vUhzO1r3NJf9WOxxXjHx78a+IfDOuabaaNeLbxzwO7ho1bJBGOte0c4x6VSv8AS9PvnVryyguGXoXjBIqz5DLcVRw2JVWtT54rofGGp6vfajrc2p3sge6lcM7BcAkY/DtW34p8d+KNe0ttM1HUPNs3xlBEo6HI5r6tXw7omc/2VZj/ALYj/CnDw/oo/wCYXaf9+R/hUcp9lLjLBycG8N8G2u34Hzr8B/CGjeLZNUTWbdpUgEeza5XGd2f5V9B+G9BsPDuiJpemRGK2i3FFLEkE8960LPTrKzLNaWsUBb72xAM1axnqKtJI+ZznOauZYh1NVF20vorHyL8PHD/FnTg3/QTc/wDjzV7b8efEeseGPD9jdaLdC3mludjkoG42k967qDRNKgnFxFp1skoO4SLEAwPrmrF3Y2t7EI7u2jnUHIDqDilFcqsdWOzyji8XSrSp+7BWa7nC/ArxFq/iXwnLfazOJrhbp0DBQvAA44ql8RPhr4XbR9Z1v7NL9t8mScN5pxvxnOK9IsrO3s4vKtYEhj67VUAZqWSFJYmikRXRhhlbkEVTV0edHM5UsY8Rh/cTey7dj5M+DHhjS/E3jA6dqsTS24t3k2qSuCCMfzr2v/hS3gcIT9gmzjp57V31ppWnWT+bbWNvFJjG6OMA4q6Fx7VMUrHoZpxLisXX9pSk4q21z5o1LxhruieI5PBtlcrFo8U62iQ+UCRESARk8ngnmvYPCHw58NaBqsWr6dayx3SKVBMpIwRg8V08ujaXJdfaZLC3aVmDF/KGSfXOK0lAGMD6UJWObG5tGtTUKEeTS0tfi9Tl/GXgrQvFclvJq8EkrQA+WVkK9fpXzF8UtGstC8a3+l6dGyW0JUIrNk8gV9iSD2zWdcaPplxO082n20sjdWaIEmhxTN8j4gq5ZNuV5RtZK/4nnmifBzwZNptrcyWc/mSRKzfvmHJHNaX/AAp3wXjBs5j9Z2r0CJAkaqoAAGAMdKfj/OKdkcNTOsdOTftZfefOHxG1TUfhtriaJ4QmFlZSxid0Zd5Lk4Jye2K9u+HOpXWreDtNv72TzLiaENI2MZP4Vo32k6deyrNdWFvNIOAzxhjVy2hjgiWKKNY0XoqjAFBpjcxpYnDwh7O01vLuTUUUUHkBRRRQAUUUUAIaKKKLALRRRQAUUUUAFFFFABRRRQAUUUUAFJS0UAFFFFACUtFFACUtFFABSUtFABRRRQAUUUUAJS0UUAJS0UUAJS0UUAJS0UUAFJS0UAFFFFABRRRQAUUUUAFFFFABRRRQAlFBooAWiiigApKWmk4YD1oAdRUe8kZxwKVmK9e/TFAD6KB0o4oAKKKKACikJooAWiijigApKKZI5BwKAH0tRqxI7elKGOMnoMn8qAH0U1TnmncUAFFFITzigBaKbk7cnHTNLQAUtR7zkE9DT80ALRRRQAUUUUAFFFIaAFophJJOMYpGYj8BzQBJRSL0paACig4xTRng0AOooooAKKKKACiiigBD0ooNFAH/2Q==";
paparBank();
