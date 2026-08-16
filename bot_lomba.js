var scriptProperties = PropertiesService.getScriptProperties();
var token = scriptProperties.getProperty('TELEGRAM_TOKEN');
var sheetId = scriptProperties.getProperty('SHEET_ID');
var grupChatId = scriptProperties.getProperty('GRUP_CHAT_ID');
var folderId = scriptProperties.getProperty('FOLDER_ID');

function doPost(e) {
   if (!e || !e.postData || !e.postData.contents) return ContentService.createTextOutput("OK");
   try {
      var update = JSON.parse(e.postData.contents);

      if (update.callback_query) {
         handleCallback(update.callback_query);
         return;
      }

      var msg = update.message;
      if (!msg) return;

      var chatId = msg.chat.id;
      var text = msg.text || msg.caption || "";

      // Command Routing
      if (text === "/cekid") {
         sendMessage(chatId, "ID untuk chat ini adalah:\n`" + chatId + "`\n\nSilakan copy angka di atas dan masukkan persis seperti itu ke dalam nilai GRUP_CHAT_ID di Script Properties!");
         return ContentService.createTextOutput("OK");
      }

      if (text === "/start" || text.toLowerCase() === "hey") {
         return handleCommandStart(chatId);
      }

      if (text === "/tutor") {
         return handleCommandTutor(chatId);
      }

      if (text.startsWith("/info")) {
         return handleCommandInfo(chatId, text);
      }

      if (text.startsWith("/daftar ")) {
         return handleCommandDaftar(msg, chatId, text);
      }

      if (text.startsWith("/i ")) {
         return handleCommandInputLomba(chatId, text);
      }

      if (text.startsWith("/a ")) {
         return handleCommandAmbilDelegasi(chatId, text);
      }

      if (text.startsWith("/f ")) {
         return handleCommandFoto(msg, chatId, text);
      }

      if (text.startsWith("/hapus ")) {
         return handleCommandHapus(chatId, text);
      }

   } catch (error) {
      console.error("Error in doPost:", error);
   }
   return ContentService.createTextOutput("OK");
}

// ==========================================
// COMMAND HANDLERS
// ==========================================

function handleCommandStart(chatId) {
   sendMessage(chatId, "Halo Tim HR! Kenalin, aku *Victoria* 🏆, asisten digital 24 jam kebanggaan divisi Human Resource UKBA.\n\nKetik `/tutor` kalau kamu butuh panduan, atau `/info` untuk lihat daftar lomba ter-update yang siap kita menangkan!");
}

function handleCommandTutor(chatId) {
   var tutorText = "📚 *PANDUAN LENGKAP BOT LOMBA* 📚\n\n" +
      "🔹 `/i` *(Input Lomba Baru)*\nKetik langsung:\n`/i Nama Lomba, Penyelenggara, Tgl/Bln Pelaksanaan, Link, Lokasi`\n\n" +
      "🔹 `/a` *(Daftar/Ambil Delegasi Lomba)*\nKetik: `/a ID_Lomba Nama_Peserta`\n\n" +
      "🔹 `/info` *(Daftar Lomba)*\n" +
      "   • `/info` : Lihat lomba yang pendaftarannya masih buka\n" +
      "   • `/info semua` : Lihat semua data lomba\n" +
      "   • `/info bulan [nama_bulan]` : Rekap lomba bulan tertentu\n\n" +
      "🔹 `/f` *(Upload Bukti Daftar/Sertifikat)*\nKirim foto bukti, beri caption: `/f ID_Lomba`\n\n" +
      "🔹 `/hapus` *(Hapus Data Lomba)*\nKetik: `/hapus ID_Lomba`\n\n" +
      "🔹 `/daftar Nama Lengkap`\n_(Wajib! Agar bot bisa kirim pengingat ke DM-mu)_";
   sendMessage(chatId, tutorText);
}

function handleCommandInfo(chatId, text) {
   var inputInfo = text.toLowerCase().trim();
   var sheet = SpreadsheetApp.openById(sheetId).getSheetByName("DATA PERLOMBAAN");
   if (!sheet) return sendMessage(chatId, "❌ Sheet 'DATA PERLOMBAAN' tidak ditemukan.");

   var data = sheet.getDataRange().getDisplayValues();
   var namaHariArr = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
   var namaBulanArr = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
   var hariIni = new Date();
   hariIni.setHours(0, 0, 0, 0);
   var tahunIni = hariIni.getFullYear();
   var mode = "mendatang";
   var targetBulan = -1;

   if (inputInfo === "/info semua") {
      mode = "semua";
   } else if (inputInfo.startsWith("/info bulan")) {
      mode = "bulan";
      var parts = inputInfo.split(" ");
      if (parts.length > 2) {
         var bulanInput = parts[2];
         for (var b = 0; b < namaBulanArr.length; b++) {
            if (namaBulanArr[b].toLowerCase() === bulanInput) {
               targetBulan = b; break;
            }
         }
         if (targetBulan === -1) return sendMessage(chatId, "❌ Nama bulan tidak dikenali. Gunakan contoh: `/info bulan maret`");
      } else {
         targetBulan = hariIni.getMonth();
      }
   }

   var listLomba = "";
   var count = 0;

   // Data mulai dari baris ke-3 (indeks 2)
   for (var i = 2; i < data.length; i++) {
      var idLomba = data[i][1]; // B: ID LOMBA
      var namaLomba = data[i][2]; // C: NAMA LOMBA
      var penyelenggara = data[i][3]; // D: PENYELENGGARA
      var deadline = data[i][4]; // E: WAKTU PELAKSANAAN
      var linkInfo = data[i][5]; // F: LINK
      var lokasi = data[i][6]; // G: LOKASI
      var delegasi = data[i][7] ? String(data[i][7]).trim() : ""; // H: PESERTA

      if (idLomba && deadline) {
         var tglAcara;
         if (deadline instanceof Date) {
            tglAcara = new Date(deadline);
            tglAcara.setHours(0, 0, 0, 0);
         } else {
            var waktuTeks = String(deadline).trim();
            var parts = waktuTeks.split(" ");
            var dateParts = parts[0].split(/[-/]/);
            if (dateParts.length >= 2) {
               tglAcara = new Date(tahunIni, parseInt(dateParts[1], 10) - 1, parseInt(dateParts[0], 10), 0, 0, 0);
            }
         }

         if (tglAcara && !isNaN(tglAcara.getTime())) {
            var tglFormat = String(tglAcara.getDate()).padStart(2, '0');
            var namaHari = namaHariArr[tglAcara.getDay()];
            var namaBulanStr = namaBulanArr[tglAcara.getMonth()];
            var waktuTampil = namaHari + ", " + tglFormat + " " + namaBulanStr;
            var rincian = "🔹 *" + idLomba + "* (" + penyelenggara + " - " + namaLomba + ")\n📍 Waktu Pelaksanaan: " + waktuTampil + "\n🔗 Link: " + linkInfo + "\n🏢 Lokasi: " + lokasi + "\n";
            var masukKriteria = false;

            if (mode === "semua") {
               masukKriteria = true;
            } else if (mode === "bulan") {
               if (tglAcara.getMonth() === targetBulan) masukKriteria = true;
            } else if (mode === "mendatang") {
               tglAcara.setHours(0, 0, 0, 0);
               var belumLewat = tglAcara.getTime() >= hariIni.getTime();
               if (belumLewat) masukKriteria = true;
            }

            if (masukKriteria) {
               if (delegasi === "") listLomba += rincian + "⬜ Delegasi: _(Belum ada delegasi)_\n\n";
               else listLomba += rincian + "✅ Delegasi: *" + delegasi + "*\n\n";
               count++;
            }
         }
      }
   }

   if (count === 0) {
      if (mode === "mendatang") {
         return sendMessage(chatId, "✨ *Wah, daftar lomba kita lagi kosong nih!* ✨\n\nBelum ada jadwal pendaftaran lomba dalam waktu dekat. Waktunya tim HR menyusun strategi baru~ 🏆");
      } else if (mode === "bulan") {
         return sendMessage(chatId, "📅 *REKAP LOMBA BULAN " + namaBulanArr[targetBulan].toUpperCase() + "* 📅\n\n_(Belum ada data pendaftaran lomba untuk bulan ini. Yuk, cari info lomba lagi!)_");
      } else {
         return sendMessage(chatId, "📋 *SEMUA DATA LOMBA HR UKBA* 📋\n\n_(Belum ada data lomba di database, Victoria menunggu tugas dari kalian!)_");
      }
   }

   var headerInfo = "";
   if (mode === "mendatang") headerInfo = "📋 *LOMBA MENDATANG (MASIH BUKA)* 📋\n\n";
   else if (mode === "semua") headerInfo = "📋 *SEMUA DATA LOMBA* 📋\n\n";
   else headerInfo = "📅 *REKAP LOMBA BULAN " + namaBulanArr[targetBulan].toUpperCase() + "* 📅\n\n";
   var finalInfo = headerInfo + listLomba;

   if (finalInfo.length > 4000) {
      var pesanArray = finalInfo.split("\n\n");
      var pesanKirim = "";
      for (var p = 0; p < pesanArray.length; p++) {
         if ((pesanKirim.length + pesanArray[p].length) > 4000) {
            sendMessage(chatId, pesanKirim.trim());
            pesanKirim = "";
         }
         pesanKirim += pesanArray[p] + "\n\n";
      }
      if (pesanKirim.trim() !== "") sendMessage(chatId, pesanKirim.trim());
   } else {
      sendMessage(chatId, finalInfo.trim());
   }
}

function handleCommandDaftar(msg, chatId, text) {
   var namaInputRaw = text.replace("/daftar ", "").trim();
   var userId = msg.from.id;

   var validasiNama = cariNamaLengkapDatabase(namaInputRaw);
   if (validasiNama.status === "multiple") {
      var keyboard = [];
      for (var m = 0; m < validasiNama.matches.length; m++) {
         var n = validasiNama.matches[m];
         keyboard.push([{ text: n.namaLengkap, callback_data: "REG|" + n.row }]);
      }
      var replyMarkup = { inline_keyboard: keyboard };
      var pesan = "⚠️ Ditemukan " + validasiNama.matches.length + " nama yang cocok untuk '" + namaInputRaw + "'.\n\nSilakan pilih nama lengkap yang benar:";
      sendMessageWithKeyboard(chatId, pesan, replyMarkup);
      return;
   } else if (!validasiNama.status) {
      return sendMessage(chatId, validasiNama.msg);
   }

   prosesPendaftaranAkun(userId, chatId, validasiNama.namaLengkap, validasiNama.row, null);
}

function handleCommandInputLomba(chatId, text) {
   var textClean = text.replace("/i ", "").trim();
   var dataRaw = textClean.split(/\n|,/);
   var data = [];
   for (var i = 0; i < dataRaw.length; i++) {
      var item = dataRaw[i].trim();
      if (item !== "") data.push(item);
   }

   if (data.length < 5) {
      sendMessage(chatId, "❌ Format kurang lengkap!\nGunakan: `/i Nama Lomba, Penyelenggara, Tgl/Bln Pelaksanaan, Link, Lokasi`");
      return;
   }

   var sheet = SpreadsheetApp.openById(sheetId).getSheetByName("DATA PERLOMBAAN");
   if (!sheet) return sendMessage(chatId, "❌ Sheet 'DATA PERLOMBAAN' tidak ditemukan.");

   var dataID = sheet.getRange("B3:B" + sheet.getLastRow()).getValues();
   var maxID = 0;
   for (var i = 0; i < dataID.length; i++) {
      var idSekarang = dataID[i][0].toString().replace("L", ""); // Ubah prefix jadi L (Lomba)
      var angkaID = parseInt(idSekarang);
      if (!isNaN(angkaID) && angkaID > maxID) maxID = angkaID;
   }
   var nomorUrut = maxID + 1;
   var idLomba = "L" + String(nomorUrut).padStart(2, '0');

   var now = new Date();

   var tglBlnRaw = data[2].split(/[-/]/);
   var tgl = tglBlnRaw[0] ? String(tglBlnRaw[0]).trim().padStart(2, '0') : "01";
   var bln = tglBlnRaw[1] ? String(tglBlnRaw[1]).trim().padStart(2, '0') : "01";

   var waktuSheet = "'" + tgl + "/" + bln; // Tambahkan petik agar Sheets membacanya sebagai Teks
   var thn = now.getFullYear();
   var tglObj = new Date(thn, parseInt(bln) - 1, parseInt(tgl));
   var namaHari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"][tglObj.getDay()];
   var namaBulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"][tglObj.getMonth()];

   var waktuTampil = namaHari + ", " + tgl + " " + namaBulan;

   // Format tab DATA PERLOMBAAN (9 Kolom)
   // NO, ID LOMBA, NAMA LOMBA, PENYELENGGARA, WAKTU PELAKSANAAN, LINK, LOKASI, PESERTA, FOTO
   sheet.appendRow([nomorUrut, idLomba, data[0], data[1], waktuSheet, data[3], data[4], "", ""]);

   var balasan = "🚨 *INFO LOMBA BARU MASUK!* 🚨\n\n*ID Lomba:* " + idLomba + "\n*Nama Lomba:* " + data[0] + "\n*Penyelenggara:* " + data[1] + "\n*Waktu Pelaksanaan:* " + waktuTampil + "\n*Link:* " + data[3] + "\n*Lokasi:* " + data[4] + "\n\n👥 _Siapa jagoan kita yang siap mewakili? Balas pesan ini:_ \n`/a " + idLomba + " Nama Peserta`";
   sendMessage(chatId, balasan);
}

function handleCommandAmbilDelegasi(chatId, text) {
   var textAmbil = text.replace("/a ", "").trim();

   if (textAmbil === "") {
      return sendMessage(chatId, "❌ *ID Lomba atau Nama belum diisi!*\n\nContoh: `/a L01 Nama Peserta` 🏆");
   }

   var parts = textAmbil.split(" ");
   if (parts.length < 2) return sendMessage(chatId, "❌ *Format salah!*\n\nGunakan: `/a ID_Lomba Nama_Peserta`");

   var idLombaDicari = parts[0].trim().toUpperCase();
   var namaInputRaw = parts.slice(1).join(" ");

   var validasiNama = cariNamaLengkapDatabase(namaInputRaw);
   if (validasiNama.status === "multiple") {
      var keyboard = [];
      for (var m = 0; m < validasiNama.matches.length; m++) {
         var n = validasiNama.matches[m];
         keyboard.push([{ text: n.namaLengkap, callback_data: "DL|" + idLombaDicari + "|" + n.namaLengkap.substring(0, 40) }]);
      }
      var replyMarkup = { inline_keyboard: keyboard };
      var pesan = "⚠️ Ditemukan " + validasiNama.matches.length + " nama yang cocok untuk '" + namaInputRaw + "'.\n\nSilakan klik tombol di bawah ini untuk memilih nama lengkap yang benar:";
      sendMessageWithKeyboard(chatId, pesan, replyMarkup);
      return;
   } else if (!validasiNama.status) {
      return sendMessage(chatId, validasiNama.msg);
   }

   prosesPendaftaranLomba(chatId, idLombaDicari, validasiNama.namaLengkap, null);
}

function handleCommandFoto(msg, chatId, text) {
   if (!msg.photo) {
      return sendMessage(chatId, "❌ *Foto tidak terdeteksi!*\n\nKirimkan foto bukti pendaftaran/sertifikat dengan caption: `/f ID_Lomba`");
   }

   var idLombaFoto = text.replace("/f ", "").trim().toUpperCase();
   if (idLombaFoto === "") return sendMessage(chatId, "❌ Format salah! Jangan lupa masukkan ID Lomba.\nContoh caption: `/f L01`");

   var fileIdTelegram = msg.photo[msg.photo.length - 1].file_id;

   var fileDataUrl = "https://api.telegram.org/bot" + token + "/getFile?file_id=" + fileIdTelegram;
   var response = UrlFetchApp.fetch(fileDataUrl);
   var filePath = JSON.parse(response.getContentText()).result.file_path;
   var downloadUrl = "https://api.telegram.org/file/bot" + token + "/" + filePath;
   var blob = UrlFetchApp.fetch(downloadUrl).getBlob();

   var folder = DriveApp.getFolderById(folderId);
   var savedFile = folder.createFile(blob);
   savedFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

   var fileIdDrive = savedFile.getId();
   var directImageUrl = "https://drive.google.com/uc?export=view&id=" + fileIdDrive;

   var sheet = SpreadsheetApp.openById(sheetId).getSheetByName("DATA PERLOMBAAN");
   if (!sheet) return sendMessage(chatId, "❌ Sheet 'DATA PERLOMBAAN' tidak ditemukan.");

   var dataAll = sheet.getDataRange().getValues();
   var barisDitemukan = -1;
   for (var i = 2; i < dataAll.length; i++) {
      if (dataAll[i][1] === idLombaFoto) { barisDitemukan = i + 1; break; } // B: ID LOMBA
   }

   if (barisDitemukan !== -1) {
      // I: FOTO (Kolom ke-9)
      sheet.getRange(barisDitemukan, 9).setFormula('=IMAGE("' + directImageUrl + '")');
      sendMessage(chatId, "📸 *Bukti Pendaftaran Berhasil Diupload!*\n\nTerima kasih atas laporannya. Fotonya sudah dipajang rapi oleh Victoria di database HR kita! Semangat berlomba! 🏆");
   } else {
      sendMessage(chatId, "❌ Foto gagal diproses: ID Lomba *" + idLombaFoto + "* tidak ditemukan di database.");
   }
}

function handleCommandHapus(chatId, text) {
   var idLombaHapus = text.replace("/hapus ", "").trim().toUpperCase();

   if (idLombaHapus === "") {
      return sendMessage(chatId, "❌ Format salah!\nGunakan: `/hapus ID_LOMBA`\nContoh: `/hapus L01`");
   }

   var sheet = SpreadsheetApp.openById(sheetId).getSheetByName("DATA PERLOMBAAN");
   if (!sheet) return sendMessage(chatId, "❌ Sheet 'DATA PERLOMBAAN' tidak ditemukan.");

   var dataAll = sheet.getDataRange().getValues();
   var barisDitemukan = -1;

   for (var i = 2; i < dataAll.length; i++) {
      if (dataAll[i][1] === idLombaHapus) {
         barisDitemukan = i + 1;
         break;
      }
   }

   if (barisDitemukan !== -1) {
      // Hapus baris yang ditemukan
      sheet.deleteRow(barisDitemukan);

      // Perbarui penomoran (kolom NO) setelah baris dihapus
      var lastRow = sheet.getLastRow();
      if (lastRow >= 3) {
         // Tulis ulang urutan nomor pada kolom A (mulai dari baris ke-3 sampai lastRow)
         var newNumbers = [];
         for (var n = 1; n <= (lastRow - 2); n++) {
            newNumbers.push([n]);
         }
         sheet.getRange(3, 1, newNumbers.length, 1).setValues(newNumbers);
      }

      sendMessage(chatId, "✅ Data perlombaan dengan ID *" + idLombaHapus + "* berhasil dihapus.\n\nNomor urut otomatis telah disesuaikan.");
   } else {
      sendMessage(chatId, "❌ ID Lomba *" + idLombaHapus + "* tidak ditemukan di database.");
   }
}

// ==========================================
// FUNGSI HELPER
// ==========================================

function cariNamaLengkapDatabase(inputRaw) {
   var sheetData = SpreadsheetApp.openById(sheetId).getSheetByName("DATA ANGGOTA");
   if (!sheetData) return { status: false, msg: "❌ Sheet 'DATA ANGGOTA' tidak ditemukan." };

   var data = sheetData.getDataRange().getValues();
   var keywords = inputRaw.toLowerCase().split(" ");
   var matches = [];

   // Data mulai dari baris 3 (index 2)
   for (var i = 2; i < data.length; i++) {
      // Cari di seluruh baris anggota
      var barisTeks = data[i].join(" ").toLowerCase();
      var isMatch = true;
      for (var k = 0; k < keywords.length; k++) {
         if (barisTeks.indexOf(keywords[k]) === -1) {
            isMatch = false; break;
         }
      }
      if (isMatch) {
         matches.push({ namaLengkap: data[i][1], row: i + 1 }); // B: NAMA ANGGOTA (indeks 1)
      }
   }

   if (matches.length === 1) return { status: true, namaLengkap: matches[0].namaLengkap, row: matches[0].row };
   if (matches.length > 1) return { status: "multiple", matches: matches };
   return { status: false, msg: "❌ Nama '" + inputRaw + "' tidak terdaftar di database anggota." };
}

function prosesPendaftaranAkun(userId, chatId, namaBaku, rowIndex, messageIdToEdit) {
   var sheetUser = SpreadsheetApp.openById(sheetId).getSheetByName("DATA ANGGOTA");
   if (!sheetUser) {
      var err = "❌ Error: Sheet 'DATA ANGGOTA' tidak ditemukan.";
      if (messageIdToEdit) editMessageText(chatId, messageIdToEdit, err);
      else sendMessage(chatId, err);
      return;
   }

   // Tulis ID Telegram ke Kolom D pada baris yang cocok
   if (rowIndex) {
      sheetUser.getRange(rowIndex, 4).setValue(userId);
   }

   var pesanDM = "🎉 *HALO " + namaBaku.toUpperCase() + "!* 🎉\n\nIni adalah pesan otomatis dari Victoria. Akun Telegram-mu sudah berhasil terhubung dengan database HR UKBA!\n\nMulai sekarang, semua pengingat terkait persiapan dan deadline pendaftaran lomba pribadimu akan masuk langsung ke chat ini. Semangat! 🏆";

   var urlDM = "https://api.telegram.org/bot" + token + "/sendMessage";
   var payloadDM = { "chat_id": String(userId), "text": pesanDM, "parse_mode": "Markdown" };
   var optionsDM = { "method": "post", "contentType": "application/json", "payload": JSON.stringify(payloadDM), "muteHttpExceptions": true };

   var response = UrlFetchApp.fetch(urlDM, optionsDM);
   var jsonResponse = JSON.parse(response.getContentText());

   var pesanChat = "";
   if (jsonResponse.ok) {
      if (String(chatId) !== String(userId)) {
         pesanChat = "✅ *" + namaBaku + "* berhasil didaftarkan! Cek DM kamu sekarang, Victoria sudah kirim pesan perkenalan ke sana. 🏆";
      }
   } else {
      pesanChat = "⚠️ *" + namaBaku + "* berhasil didaftarkan di database, *TAPI* Victoria gagal mengirim DM kepadamu.\n\n*Solusi:* Klik profil bot ini, masuk ke chat pribadi, dan klik tombol **START** (atau ketik /start) agar Victoria punya izin untuk mengingatkanmu via DM! 🏆";
   }

   if (pesanChat !== "") {
      if (messageIdToEdit) editMessageText(chatId, messageIdToEdit, pesanChat);
      else sendMessage(chatId, pesanChat);
   } else if (messageIdToEdit) {
      editMessageText(chatId, messageIdToEdit, "✅ Akun *" + namaBaku + "* berhasil didaftarkan.");
   }
}

function prosesPendaftaranLomba(chatId, idLombaDicari, namaBaku, messageIdToEdit) {
   var sheet = SpreadsheetApp.openById(sheetId).getSheetByName("DATA PERLOMBAAN");
   if (!sheet) return;

   var dataAll = sheet.getDataRange().getValues();
   var barisDitemukan = -1;

   for (var i = 2; i < dataAll.length; i++) {
      if (dataAll[i][1] === idLombaDicari) { barisDitemukan = i + 1; break; }
   }

   if (barisDitemukan !== -1) {
      var selDelegasi = sheet.getRange(barisDitemukan, 8); // H: PESERTA (Kolom ke-8)
      var delegasiSekarang = selDelegasi.getValue().toString().trim();
      var pesan = "";

      if (delegasiSekarang === "") {
         selDelegasi.setValue(namaBaku);
         pesan = "✅ *PESERTA DICATAT!*\n\n*ID Lomba:* " + idLombaDicari + "\n*Peserta:* *" + namaBaku + "*\n\nSelamat berjuang membawa nama baik UKBA! 🏆";
      } else {
         if (delegasiSekarang.indexOf(namaBaku) !== -1) {
            pesan = "⚠️ *" + namaBaku + "*, kamu sudah terdaftar sebagai perwakilan di lomba ini!";
         } else {
            var delegasiBaru = delegasiSekarang + ", " + namaBaku;
            selDelegasi.setValue(delegasiBaru);
            pesan = "✅ *PESERTA TAMBAHAN DICATAT!*\n\n*ID Lomba:* " + idLombaDicari + "\n*Daftar Peserta Lengkap:*\n" + delegasiBaru + "\n\nSemakin ramai semakin seru! Selamat berjuang! 🏆";
         }
      }

      if (messageIdToEdit) editMessageText(chatId, messageIdToEdit, pesan);
      else sendMessage(chatId, pesan);
   } else {
      var pesan = "❌ ID Lomba *" + idLombaDicari + "* tidak ditemukan.";
      if (messageIdToEdit) editMessageText(chatId, messageIdToEdit, pesan);
      else sendMessage(chatId, pesan);
   }
}

function prosesDelegasiTag(delegasiString) {
   var arrDelegasi = delegasiString.split(",");
   var mentions = [];
   var dmList = [];

   var sheetUser = SpreadsheetApp.openById(sheetId).getSheetByName("DATA ANGGOTA");
   if (!sheetUser) return { mentionText: "*" + delegasiString + "*", dmList: [] };

   var dataUser = sheetUser.getDataRange().getValues();

   for (var d = 0; d < arrDelegasi.length; d++) {
      var nama = arrDelegasi[d].trim();
      var foundId = null;

      for (var i = 2; i < dataUser.length; i++) {
         if (dataUser[i][1] && nama.toLowerCase().indexOf(String(dataUser[i][1]).toLowerCase()) !== -1) {
            foundId = dataUser[i][3]; // D: ID TELEGRAM
            break;
         }
      }

      if (foundId) {
         mentions.push("[" + nama + "](tg://user?id=" + foundId + ")");
         dmList.push({ id: foundId, nama: nama });
      } else {
         mentions.push("*" + nama + "*");
      }
   }
   return { mentionText: mentions.join(", "), dmList: dmList };
}

function sendMessage(chatId, text) {
   var url = "https://api.telegram.org/bot" + token + "/sendMessage";
   var payload = { "chat_id": String(chatId), "text": text, "parse_mode": "Markdown" };
   var options = { "method": "post", "contentType": "application/json", "payload": JSON.stringify(payload), "muteHttpExceptions": true };
   try { 
      var response = UrlFetchApp.fetch(url, options); 
      var json = JSON.parse(response.getContentText());
      if (!json.ok) {
         console.error("Telegram API Error: " + json.description + " | Text: " + text);
         if (json.description && json.description.indexOf("parse entities") !== -1) {
            delete payload.parse_mode;
            options.payload = JSON.stringify(payload);
            UrlFetchApp.fetch(url, options);
         }
      }
   } catch (e) { 
      console.error("sendMessage Error", e); 
   }
}

function sendMessageWithKeyboard(chatId, text, replyMarkup) {
   var url = "https://api.telegram.org/bot" + token + "/sendMessage";
   var payload = {
      "chat_id": String(chatId),
      "text": text,
      "parse_mode": "Markdown",
      "reply_markup": replyMarkup
   };
   var options = { "method": "post", "contentType": "application/json", "payload": JSON.stringify(payload) };
   try { UrlFetchApp.fetch(url, options); } catch (e) { console.error("sendMessageWithKeyboard Error", e); }
}

function editMessageText(chatId, messageId, text) {
   var url = "https://api.telegram.org/bot" + token + "/editMessageText";
   var payload = {
      "chat_id": String(chatId),
      "message_id": messageId,
      "text": text,
      "parse_mode": "Markdown"
   };
   var options = { "method": "post", "contentType": "application/json", "payload": JSON.stringify(payload) };
   try { UrlFetchApp.fetch(url, options); } catch (e) { console.error("editMessageText Error", e); }
}

function handleCallback(callbackQuery) {
   var data = callbackQuery.data;
   var chatId = callbackQuery.message.chat.id;
   var messageId = callbackQuery.message.message_id;

   if (data.startsWith("DL|")) {
      var parts = data.split("|");
      var idLomba = parts[1];
      var namaBaku = parts[2];
      prosesPendaftaranLomba(chatId, idLomba, namaBaku, messageId);
   } else if (data.startsWith("REG|")) {
      var parts = data.split("|");
      var rowIndex = parseInt(parts[1]);
      var userId = callbackQuery.from.id;

      var sheetUser = SpreadsheetApp.openById(sheetId).getSheetByName("DATA ANGGOTA");
      var namaBaku = "Anggota";
      if (sheetUser && !isNaN(rowIndex)) {
         namaBaku = sheetUser.getRange(rowIndex, 2).getValue();
      }
      prosesPendaftaranAkun(userId, chatId, namaBaku, rowIndex, messageId);
   }

   var url = "https://api.telegram.org/bot" + token + "/answerCallbackQuery?callback_query_id=" + callbackQuery.id;
   try { UrlFetchApp.fetch(url); } catch (e) { }
}

// ==========================================
// BACKGROUND JOBS / CRON JOBS
// ==========================================
// Trigger ini diset berjalan setiap hari (misal jam 8 pagi)
function reminderBelumAdaPeserta() {
   var sheet = SpreadsheetApp.openById(sheetId).getSheetByName("DATA PERLOMBAAN");
   if (!sheet) return;
   var data = sheet.getDataRange().getValues();
   var pesan = "";

   var hariIni = new Date();
   hariIni.setHours(0, 0, 0, 0);
   var tahunIni = hariIni.getFullYear();
   var namaHariArr = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

   for (var i = 2; i < data.length; i++) {
      var idLomba = data[i][1];
      var namaLomba = data[i][2];
      var penyelenggara = data[i][3];
      var deadline = data[i][4];
      var delegasi = data[i][6];

      if (idLomba !== "" && delegasi === "" && deadline !== "") {
         var tglAcara;

         if (deadline.constructor.name === "Date") {
            tglAcara = new Date(deadline);
         } else {
            var waktuTeks = String(deadline).trim();
            var parts = waktuTeks.split(" ");
            var dateParts = parts[0].split(/[-/]/);
            if (dateParts.length >= 2) tglAcara = new Date(tahunIni, parseInt(dateParts[1]) - 1, parseInt(dateParts[0]));
         }

         if (tglAcara && !isNaN(tglAcara.getTime())) {
            var hariIndex = tglAcara.getDay();
            var namaHari = namaHariArr[hariIndex];

            tglAcara.setHours(0, 0, 0, 0);
            var selisihWaktu = tglAcara.getTime() - hariIni.getTime();
            var selisihHari = Math.ceil(selisihWaktu / (1000 * 3600 * 24));

            // Jika belum lewat deadline dan belum ada yang ikut
            if (selisihHari >= 0) {
               pesan += "🔹 *" + idLomba + "* (" + penyelenggara + " - " + namaLomba + ")\n📍 Deadline: " + namaHari + ", " + deadline + "\n\n";
            }
         }
      }
   }

   if (pesan !== "") {
      var finalPesan = "🔔 *PANGGILAN LOMBA KOSONG* 🔔\n\nHalo Tim HR! Lomba-lomba bergengsi berikut masih buka tapi belum ada perwakilan dari kita nih:\n\n" + pesan + "Ayo tunjukkan bakatmu dan segera ambil slotnya dengan membalas `/a ID_Lomba Nama_Kamu`! Siapa takut? 🏆";
      sendMessage(grupChatId, finalPesan);
   }
}

// Trigger ini diset berjalan setiap hari
function reminderDeadlinePeserta() {
   var sheet = SpreadsheetApp.openById(sheetId).getSheetByName("DATA PERLOMBAAN");
   if (!sheet) return;
   var data = sheet.getDataRange().getValues();

   var hariIni = new Date();
   hariIni.setHours(0, 0, 0, 0);
   var tahunIni = hariIni.getFullYear();

   var namaHariArr = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
   var namaBulanArr = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

   for (var i = 2; i < data.length; i++) {
      var idLomba = data[i][1];
      var namaLomba = data[i][2];
      var penyelenggara = data[i][3];
      var deadline = data[i][4];
      var lokasi = data[i][5];
      var delegasi = data[i][6];

      if (idLomba !== "" && delegasi !== "" && deadline !== "") {
         var tglAcara;
         var jam = "00";
         var menit = "00";

         if (deadline instanceof Date) {
            tglAcara = new Date(deadline);
            jam = String(tglAcara.getHours()).padStart(2, '0');
            menit = String(tglAcara.getMinutes()).padStart(2, '0');
         } else {
            var waktuTeks = String(deadline).trim();
            var parts = waktuTeks.split(" ");
            var dateParts = parts[0].split(/[-/]/);

            if (dateParts.length >= 2) {
               var tParts = parts[1] ? parts[1].replace(/[^0-9:]/g, "").split(":") : ["00", "00"];
               jam = String(tParts[0] || "00").padStart(2, '0');
               menit = String(tParts[1] || "00").padStart(2, '0');
               tglAcara = new Date(tahunIni, parseInt(dateParts[1]) - 1, parseInt(dateParts[0]), parseInt(jam), parseInt(menit));
            }
         }

         if (tglAcara && !isNaN(tglAcara.getTime())) {
            var tglAcaraAsli = new Date(tglAcara.getTime());
            tglAcara.setHours(0, 0, 0, 0);
            var selisihWaktu = tglAcara.getTime() - hariIni.getTime();
            var selisihHari = Math.ceil(selisihWaktu / (1000 * 3600 * 24));

            if (selisihHari < 0) continue;
            if (selisihHari === 0 && tglAcaraAsli.getTime() < new Date().getTime()) continue;

            // Kirim notif H-3, H-1, dan H-0
            if (selisihHari === 3 || selisihHari <= 1) {
               var labelHari = (selisihHari === 0) ? "🚨 *HARI TERAKHIR DAFTAR!*" : "⏳ *H-" + selisihHari + " PENDAFTARAN DITUTUP*";

               var tglFormat = String(tglAcara.getDate()).padStart(2, '0');
               var namaHari = namaHariArr[tglAcara.getDay()];
               var namaBulan = namaBulanArr[tglAcara.getMonth()];
               var waktuTampil = namaHari + " (" + jam + ":" + menit + " WIB) " + tglFormat + " " + namaBulan;
               var infoDelegasi = prosesDelegasiTag(delegasi);
               var pesanGrup = "⏰ *REMINDER LOMBA* ⏰\n\n" + labelHari + "\n\nHalo " + infoDelegasi.mentionText + "! Waktu persiapan kalian semakin menipis nih:\n\n🔹 *" + namaLomba + "* (" + penyelenggara + ")\n📍 " + waktuTampil + " - " + lokasi + "\n\nYuk segera lengkapi berkasnya dan jangan lupa kirim foto bukti daftar/sertifikat pakai `/f " + idLomba + "` ya! Semangat! 🏆";
               sendMessage(grupChatId, pesanGrup);

               for (var d = 0; d < infoDelegasi.dmList.length; d++) {
                  var userTarget = infoDelegasi.dmList[d];
                  var pesanDM = "⏰ *REMINDER PERSONAL* ⏰\n\n" + labelHari + "\n\nHalo *" + userTarget.nama + "*! Ini pengingat langsung dari Victoria untuk persiapan lombamu:\n\n🔹 *" + namaLomba + "* (" + penyelenggara + ")\n📍 " + waktuTampil + " - " + lokasi + "\n\nJangan sampai terlewat ya! Victoria tunggu kabar baiknya! 🏆";
                  sendMessage(userTarget.id, pesanDM);
               }
            }
         }
      }
   }
}

// ==========================================
// FUNGSI SETUP & MAINTENANCE (SEKALI JALAN)
// ==========================================

function setWebhook() {
  var webAppUrl = "https://script.google.com/macros/s/AKfycbz0hheJ_fewjc5PMKhHdKYymocYfbh3A7Qww-pbUPTSHzHYdkmp9z6Hejb0locvausF/exec"; 
  
  if (webAppUrl === "PASTE_WEB_APP_URL_DISINI") {
    Logger.log("Tolong ganti variabel webAppUrl dengan URL Web App kamu yang sebenarnya!");
    return;
  }
  
  var response = UrlFetchApp.fetch("https://api.telegram.org/bot" + token + "/setWebhook?url=" + webAppUrl);
  Logger.log(response.getContentText());
}

function setBotProfile() {
  var urlName = "https://api.telegram.org/bot" + token + "/setMyName";
  UrlFetchApp.fetch(urlName, { 
    method: "post", 
    contentType: "application/json", 
    payload: JSON.stringify({ name: "Victoria HRD UKBA" }) 
  });
  
  var urlDesc = "https://api.telegram.org/bot" + token + "/setMyDescription";
  UrlFetchApp.fetch(urlDesc, { 
    method: "post", 
    contentType: "application/json", 
    payload: JSON.stringify({ description: "Halo! Aku Victoria, asisten digital 24 jam kebanggaan Divisi HR UKBA yang siap bantu kamu mengelola pendaftaran dan delegasi lomba secara otomatis!" }) 
  });
  
  var urlShortDesc = "https://api.telegram.org/bot" + token + "/setMyShortDescription";
  UrlFetchApp.fetch(urlShortDesc, { 
    method: "post", 
    contentType: "application/json", 
    payload: JSON.stringify({ short_description: "Asisten cerdas kebanggaan Divisi HR UKBA yang siap membantu 24/7!" }) 
  });
  
  Logger.log("Profil bot berhasil dipulihkan! Silakan cek di Telegram.");
}
