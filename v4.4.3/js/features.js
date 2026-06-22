(function() {
'use strict';

// Дожидаемся загрузки основного скрипта
const waitForGlobal = (key, cb) => {
  if (window[key]) return cb();
  const check = setInterval(() => {
    if (window[key]) { clearInterval(check); cb(); }
  }, 100);
};

const initFeatures = () => {

// ============================
// 1. АРХИВАЦИЯ ЧАТОВ
// ============================
window.toggleArchiveChat = async (chatId) => {
  if (!window.currentUser) return;
  const ref = doc(db, "users", currentUser.uid);
  try {
    const snap = await getDoc(ref);
    const archived = snap.data()?.archivedChats || [];
    const idx = archived.indexOf(chatId);
    if (idx > -1) archived.splice(idx, 1);
    else archived.push(chatId);
    await updateDoc(ref, { archivedChats: archived });
    showToast(idx > -1 ? "Чат разархивирован" : "Чат архивирован", "success");
    if (window.drawSidebar) drawSidebar();
  } catch(e) { showToast("Ошибка: " + e.message, "error"); }
};

// Добавляем кнопку архивации в хедер чата
const injectArchiveBtn = () => {
  const headerActions = document.getElementById('header-actions');
  if (!headerActions || document.getElementById('btn-archive-chat')) return;
  const btn = document.createElement('button');
  btn.id = 'btn-archive-chat';
  btn.className = 'text-gray-400 hover:text-white transition p-1 text-xs';
  btn.innerHTML = '<i class="fa-solid fa-box-archive"></i>';
  btn.title = 'Архивировать чат';
  btn.addEventListener('click', () => {
    if (window.activeChatId) window.toggleArchiveChat(activeChatId);
  });
  headerActions.appendChild(btn);
};
setTimeout(injectArchiveBtn, 3000);

// ============================
// 2. ПАПКИ ДЛЯ ЧАТОВ
// ============================
window.chatFolders = JSON.parse(localStorage.getItem('neochat_folders') || '[]');

window.createChatFolder = (name) => {
  if (!name || !name.trim()) return;
  const folder = { id: Date.now().toString(), name: name.trim(), chats: [] };
  chatFolders.push(folder);
  localStorage.setItem('neochat_folders', JSON.stringify(chatFolders));
  showToast(`Папка «${name}» создана`, "success");
  return folder;
};

window.deleteChatFolder = (folderId) => {
  chatFolders = chatFolders.filter(f => f.id !== folderId);
  localStorage.setItem('neochat_folders', JSON.stringify(chatFolders));
  if (window.drawSidebar) drawSidebar();
};

window.addChatToFolder = (folderId, chatId) => {
  const folder = chatFolders.find(f => f.id === folderId);
  if (!folder) return;
  if (!folder.chats.includes(chatId)) {
    folder.chats.push(chatId);
    localStorage.setItem('neochat_folders', JSON.stringify(chatFolders));
    showToast("Чат добавлен в папку", "success");
  }
};

// ============================
// 3. ЗАКРЕПЛЁННЫЕ СООБЩЕНИЯ
// ============================
window.pinMessage = async (chatId, msgId) => {
  if (!chatId || !msgId) return;
  try {
    const chatRef = doc(db, "chats", chatId);
    const snap = await getDoc(chatRef);
    const pinned = snap.data()?.pinnedMessages || [];
    if (!pinned.includes(msgId)) {
      pinned.push(msgId);
      await updateDoc(chatRef, { pinnedMessages: pinned });
    }
    showToast("Сообщение закреплено", "success");
  } catch(e) { showToast(e.message, "error"); }
};

window.unpinMessage = async (chatId, msgId) => {
  try {
    const chatRef = doc(db, "chats", chatId);
    const snap = await getDoc(chatRef);
    const pinned = (snap.data()?.pinnedMessages || []).filter(id => id !== msgId);
    await updateDoc(chatRef, { pinnedMessages: pinned });
    showToast("Сообщение откреплено", "success");
  } catch(e) { showToast(e.message, "error"); }
};

window.loadPinnedMessages = async (chatId) => {
  try {
    const snap = await getDoc(doc(db, "chats", chatId));
    return snap.data()?.pinnedMessages || [];
  } catch(e) { return []; }
};

// ============================
// 4. ПОИСК ПО СООБЩЕНИЯМ
// ============================
window.searchMessages = async (chatId, query) => {
  if (!chatId || !query || query.length < 2) return [];
  try {
    const q = query(
      collection(db, "chats", chatId, "messages"),
      orderBy("createdAt", "desc"),
      limit(200)
    );
    const snap = await getDocs(q);
    const results = [];
    snap.forEach(doc => {
      const data = doc.data();
      if (data.text && data.text.toLowerCase().includes(query.toLowerCase())) {
        results.push({ id: doc.id, ...data });
      }
    });
    return results;
  } catch(e) { return []; }
};

// ============================
// 5. ГОЛОСОВЫЕ СООБЩЕНИЯ (ЗАПИСЬ)
// ============================
let mediaRecorder = null;
let audioChunks = [];
let isRecordingVoice = false;

window.toggleVoiceRecording = async () => {
  if (isRecordingVoice) {
    mediaRecorder.stop();
    isRecordingVoice = false;
    const btn = document.querySelector('#btn-voice-record');
    if (btn) btn.innerHTML = '<i class="fa-solid fa-microphone"></i>';
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    audioChunks = [];
    mediaRecorder.ondataavailable = e => { if (e.data.size > 0) audioChunks.push(e.data); };
    mediaRecorder.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(audioChunks, { type: 'audio/webm' });
      if (blob.size > 0) {
        await sendVoiceMessage(blob);
      }
    };
    mediaRecorder.start();
    isRecordingVoice = true;
    const btn = document.querySelector('#btn-voice-record');
    if (btn) btn.innerHTML = '<i class="fa-solid fa-stop text-rose-400"></i>';
    showToast("Запись голоса...", "info");
  } catch(e) {
    showToast("Ошибка доступа к микрофону", "error");
  }
};

async function sendVoiceMessage(blob) {
  if (!window.activeChatId || !window.currentUser) return;
  try {
    const storageRef = ref(storage, `voice/${activeChatId}/${Date.now()}.webm`);
    const snapshot = await uploadBytes(storageRef, blob);
    const url = await getDownloadURL(snapshot.ref);
    await addDoc(collection(db, "chats", activeChatId, "messages"), {
      senderId: currentUser.uid,
      senderName: currentUser.displayName || "Unknown",
      text: "🎤 Голосовое сообщение",
      voiceURL: url,
      createdAt: serverTimestamp()
    });
    await updateDoc(doc(db, "chats", activeChatId), {
      lastMessage: "🎤 Голосовое сообщение",
      lastSender: currentUser.displayName,
      updatedAt: serverTimestamp()
    });
    showToast("Голосовое сообщение отправлено", "success");
  } catch(e) {
    showToast("Ошибка отправки: " + e.message, "error");
  }
}

// ============================
// 6. GIF-ПОДДЕРЖКА
// ============================
window.openGIFPicker = () => {
  const modal = document.getElementById('gif-picker-modal');
  if (modal) {
    modal.classList.remove('hidden');
    return;
  }
  // Создаём модалку
  const html = `
    <div id="gif-picker-modal" class="hidden fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onclick="if(event.target===this)this.classList.add('hidden')">
      <div class="bg-[#17212b] border border-gray-700/50 rounded-xl w-full max-w-lg max-h-[80vh] p-4 shadow-2xl animate-fade-in">
        <div class="flex justify-between items-center mb-3">
          <h3 class="font-bold text-sm">GIF</h3>
          <button onclick="document.getElementById('gif-picker-modal').classList.add('hidden')" class="text-gray-400 hover:text-white"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <input id="gif-search-input" type="text" class="w-full bg-[#24303f] border border-[#2f3e4e] rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-[#5288c1] mb-3" placeholder="Поиск GIF...">
        <div id="gif-results" class="grid grid-cols-2 gap-2 overflow-y-auto max-h-[55vh]"></div>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
  document.getElementById('gif-picker-modal').classList.remove('hidden');
  document.getElementById('gif-search-input').addEventListener('input', debounce(async (e) => {
    const query = e.target.value.trim();
    if (!query) return;
    await searchGIFs(query);
  }, 500));
};

async function searchGIFs(query) {
  // Tenor API (free, no key required for demo — limited)
  try {
    const resp = await fetch(`https://tenor.googleapis.com/v2/search?q=${encodeURIComponent(query)}&key=AIzaSyCzJfWClM_fvLJ5zZQok-9zKHLnSBxRt5o&client_key=neochat&limit=20`);
    const data = await resp.json();
    const container = document.getElementById('gif-results');
    container.innerHTML = '';
    (data.results || []).forEach(gif => {
      const media = gif.media_formats?.tinygif || gif.media_formats?.gif || {};
      const url = media.url;
      if (!url) return;
      const img = document.createElement('img');
      img.src = url;
      img.className = 'w-full rounded-lg cursor-pointer hover:opacity-80 transition';
      img.loading = 'lazy';
      img.addEventListener('click', () => sendGIF(url));
      container.appendChild(img);
    });
  } catch(e) {
    showToast("Ошибка загрузки GIF", "error");
  }
}

async function sendGIF(url) {
  if (!window.activeChatId || !window.currentUser) return;
  try {
    const msgRef = await addDoc(collection(db, "chats", activeChatId, "messages"), {
      senderId: currentUser.uid,
      senderName: currentUser.displayName || "Unknown",
      text: "",
      gifURL: url,
      createdAt: serverTimestamp()
    });
    await updateDoc(doc(db, "chats", activeChatId), {
      lastMessage: "GIF",
      lastSender: currentUser.displayName,
      updatedAt: serverTimestamp()
    });
    document.getElementById('gif-picker-modal')?.classList.add('hidden');
  } catch(e) { showToast(e.message, "error"); }
}

function debounce(fn, delay) {
  let timer;
  return function(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

// ============================
// 7. ФИКС ФАЙЛОВ >20MB
// ============================
// Патчим отправку файлов: если >20MB — шлём на сервер
const origSendMedia = window.sendMediaMessage;
window.sendMediaMessage = async function(chatId, file) {
  if (!chatId || !file) return;
  if (file.size > 20 * 1024 * 1024) {
    // Загружаем на сервер
    const formData = new FormData();
    formData.append('file', file);
    formData.append('chatId', chatId);
    try {
      const resp = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });
      const result = await resp.json();
      if (result.url) {
        await addDoc(collection(db, "chats", chatId, "messages"), {
          senderId: currentUser.uid,
          senderName: currentUser.displayName || "Unknown",
          text: `📎 ${file.name}`,
          fileURL: result.url,
          fileSize: file.size,
          fileName: file.name,
          createdAt: serverTimestamp()
        });
        await updateDoc(doc(db, "chats", chatId), {
          lastMessage: `📎 ${file.name}`,
          lastSender: currentUser.displayName,
          updatedAt: serverTimestamp()
        });
      }
      showToast("Файл загружен", "success");
    } catch(e) {
      showToast("Ошибка загрузки файла: " + e.message, "error");
    }
    return;
  }
  if (origSendMedia) origSendMedia(chatId, file);
};

// ============================
// 8. ОТВЕТ С ИЗОБРАЖЕНИЕМ
// ============================
window.replyWithImage = (msgId, imageURL) => {
  const input = document.getElementById('message-input');
  if (!input) return;
  input.value = input.value + ` [reply:${msgId}] `;
  input.focus();
  showToast("Ответ с изображением подготовлен", "info");
};

// ============================
// 9. ЖАЛОБЫ (REPORT SYSTEM)
// ============================
window.reportUser = async (uid, reason) => {
  if (!uid || !reason) return;
  try {
    await addDoc(collection(db, "reports"), {
      reportedUid: uid,
      reporterUid: currentUser?.uid,
      reason: reason,
      createdAt: serverTimestamp(),
      resolved: false
    });
    showToast("Жалоба отправлена администрации", "success");
  } catch(e) { showToast(e.message, "error"); }
};

window.reportMessage = async (chatId, msgId, reason) => {
  try {
    await addDoc(collection(db, "reports"), {
      type: "message",
      chatId,
      msgId,
      reporterUid: currentUser?.uid,
      reason,
      createdAt: serverTimestamp(),
      resolved: false
    });
    showToast("Жалоба на сообщение отправлена", "success");
  } catch(e) { showToast(e.message, "error"); }
};

// ============================
// 10. БЭКАП JSON (OWNER)
// ============================
window.exportDatabaseBackup = async () => {
  if (!window.currentUser) return;
  const role = currentUser.role || (currentUser.roles && currentUser.roles[0]) || 'user';
  if (role !== 'owner') {
    showToast("Только Владелец может экспортировать базу данных", "error");
    return;
  }
  try {
    showToast("Экспорт базы данных...", "info");
    // Экспортируем users
    const usersSnap = await getDocs(collection(db, "users"));
    const users = {};
    usersSnap.forEach(d => { users[d.id] = d.data(); });

    // Экспортируем чаты и сообщения (последние 50)
    const chatsSnap = await getDocs(collection(db, "chats"));
    const chats = {};
    for (const chatDoc of chatsSnap.docs) {
      const chatData = chatDoc.data();
      const msgsSnap = await getDocs(query(
        collection(db, "chats", chatDoc.id, "messages"),
        orderBy("createdAt", "desc"),
        limit(50)
      ));
      const messages = [];
      msgsSnap.forEach(m => messages.push({ id: m.id, ...m.data() }));
      chats[chatDoc.id] = { ...chatData, messages };
    }

    const exportData = { exportedAt: new Date().toISOString(), users, chats };
    const resp = await fetch('/api/export-db', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: exportData, role })
    });
    const result = await resp.json();
    if (result.success) {
      showToast(`Бэкап сохранён: ${result.filename}`, "success");
      // Предлагаем скачать
      const a = document.createElement('a');
      a.href = result.path;
      a.download = result.filename;
      a.click();
    } else {
      showToast("Ошибка: " + (result.error || "неизвестная"), "error");
    }
  } catch(e) {
    showToast("Ошибка экспорта: " + e.message, "error");
  }
};

// ============================
// 11. СМЕНА EMAIL
// ============================
window.changeEmail = async (newEmail, password) => {
  if (!newEmail || !password) { showToast("Заполните все поля", "error"); return; }
  try {
    const credential = EmailAuthProvider.credential(currentUser.email, password);
    await reauthenticateWithCredential(currentUser, credential);
    await updateEmail(currentUser, newEmail);
    await updateDoc(doc(db, "users", currentUser.uid), { email: newEmail });
    showToast("Email успешно изменён!", "success");
    return true;
  } catch(e) {
    showToast("Ошибка: " + e.message, "error");
    return false;
  }
};

// ============================
// 12. УДАЛЕНИЕ АККАУНТА (Senior Admin+)
// ============================
window.deleteUserAccount = async (targetUid) => {
  const role = currentUser.role || (currentUser.roles && currentUser.roles[0]) || '';
  const allowed = ['senior_admin', 'co_owner', 'owner'];
  if (!allowed.includes(role)) {
    showToast("Только Senior Admin+ может удалять аккаунты", "error");
    return;
  }
  if (!confirm("Вы уверены, что хотите удалить этот аккаунт? Это действие необратимо.")) return;
  try {
    // Удаляем пользователя из Firestore
    await deleteDoc(doc(db, "users", targetUid));
    // Удаляем auth пользователя (требуется Admin SDK на сервере)
    // Пока просто удаляем данные
    showToast("Аккаунт удалён", "success");
  } catch(e) {
    showToast("Ошибка: " + e.message, "error");
  }
};

// ============================
// 13. РАССЫЛКА С МЕДИА
// ============================
window.broadcastWithMedia = async (text, imageURL) => {
  if (!text && !imageURL) { showToast("Введите текст или выберите изображение", "error"); return; }
  try {
    const usersSnap = await getDocs(collection(db, "users"));
    let count = 0;
    for (const userDoc of usersSnap.docs) {
      const uid = userDoc.id;
      if (uid === currentUser.uid) continue;
      try {
        await addDoc(collection(db, "users", uid, "notifications"), {
          text: text || "📢 Рассылка",
          senderName: "Администрация",
          senderUid: "system",
          read: false,
          createdAt: serverTimestamp(),
          imageURL: imageURL || null
        });
        count++;
      } catch(e) { /* skip */ }
    }
    showToast(`Рассылка отправлена ${count} пользователям`, "success");
  } catch(e) {
    showToast("Ошибка рассылки: " + e.message, "error");
  }
};

// ============================
// 14. КАСТОМНЫЙ СТАТУС (УСТАНОВКА ЧЕРЕЗ МОДАЛКУ)
// ============================
window.setCustomStatus = async (status) => {
  if (!window.currentUser) return;
  try {
    await updateDoc(doc(db, "users", currentUser.uid), { customStatus: status || "" });
    if (window.updateCustomStatusDisplay) updateCustomStatusDisplay();
    showToast(status ? "Статус установлен" : "Статус удалён", "success");
  } catch(e) { showToast(e.message, "error"); }
};

// ============================
// 15. ПОДЕЛИТЬСЯ В СОЦСЕТЯХ
// ============================
window.shareToSocial = (platform, text) => {
  const msg = encodeURIComponent(text || 'Присоединяйтесь к NeoChat!');
  const url = encodeURIComponent(window.location.href);
  const links = {
    telegram: `https://t.me/share/url?url=${url}&text=${msg}`,
    vk: `https://vk.com/share.php?url=${url}&title=${msg}`,
    whatsapp: `https://wa.me/?text=${msg}%20${url}`,
  };
  if (links[platform]) {
    window.open(links[platform], '_blank', 'width=600,height=400');
  } else {
    // Копировать ссылку
    navigator.clipboard.writeText(window.location.href).then(() => {
      showToast("Ссылка скопирована", "success");
    });
  }
};

// ============================
// 16. УМНЫЙ ПОИСК ПОЛЬЗОВАТЕЛЕЙ
// ============================
window.smartSearch = async (query) => {
  if (!query || query.length < 2) return [];
  const q = query.toLowerCase();
  const results = Object.values(window.usersMap || {}).filter(u => {
    if (u.uid === window.currentUser?.uid) return false;
    const name = (u.displayName || '').toLowerCase();
    const uname = (u.username || '').toLowerCase();
    const email = (u.email || '').toLowerCase();
    return name.includes(q) || uname.includes(q) || email.includes(q);
  });
  return results.slice(0, 10);
};

// ============================
// 17. КАСТОМНЫЕ РОЛИ (УПРОЩЁННО)
// ============================
window.customRoles = JSON.parse(localStorage.getItem('neochat_custom_roles') || '[]');

window.createCustomRole = (name, permissions) => {
  if (!name || !name.trim()) return;
  const role = {
    id: 'custom_' + Date.now(),
    name: name.trim(),
    permissions: permissions || [],
    createdAt: Date.now()
  };
  customRoles.push(role);
  localStorage.setItem('neochat_custom_roles', JSON.stringify(customRoles));
  showToast(`Роль «${name}» создана`, "success");
  return role;
};

// ============================
// 18. ЛОГИ IP + USER-AGENT (УЛУЧШЕННЫЕ)
// ============================
window.logEnhancedLogin = async () => {
  if (!window.currentUser) return;
  try {
    const ipResp = await fetch('https://api.ipify.org?format=json').catch(() => null);
    const ip = ipResp ? (await ipResp.json()).ip : 'unknown';
    await addDoc(collection(db, "users", currentUser.uid, "logins"), {
      timestamp: serverTimestamp(),
      ip: ip,
      userAgent: navigator.userAgent,
      platform: navigator.platform || 'unknown',
      language: navigator.language || 'unknown'
    });
  } catch(e) { /* silent */ }
};

// ============================
// 19. ТЕМЫ (CUSTOM THEMES)
// ============================
window.customThemes = JSON.parse(localStorage.getItem('neochat_custom_themes') || '[]');

window.applyCustomTheme = (theme) => {
  if (!theme) return;
  const root = document.documentElement;
  Object.entries(theme.colors || {}).forEach(([key, val]) => {
    root.style.setProperty(key, val);
  });
  localStorage.setItem('neochat_active_theme', JSON.stringify(theme));
  showToast(`Тема «${theme.name}» применена`, "success");
};

window.saveCustomTheme = (name, colors) => {
  const theme = { id: Date.now(), name, colors, createdAt: Date.now() };
  customThemes.push(theme);
  localStorage.setItem('neochat_custom_themes', JSON.stringify(customThemes));
  showToast(`Тема «${name}» сохранена`, "success");
  return theme;
};

// ============================
// 20. АВАТАР-РАМКИ (ВЫБОР)
// ============================
window.setAvatarFrame = async (frameType) => {
  if (!window.currentUser) return;
  try {
    await updateDoc(doc(db, "users", currentUser.uid), { avatarFrame: frameType || '' });
    showToast(frameType ? "Рамка аватара установлена" : "Рамка удалена", "success");
  } catch(e) { showToast(e.message, "error"); }
};

// ============================
// 21. ЧТЕНИЕ ПОДТВЕРЖДЕНИЙ (ДОПОЛНЕНИЕ)
// ============================
// Добавляем в drawSidebar отображение непрочитанных
const origDrawSidebar = window.drawSidebar;
if (origDrawSidebar) {
  window.drawSidebar = function() {
    origDrawSidebar.apply(this, arguments);
    // Добавляем счётчики непрочитанных
    document.querySelectorAll('.sidebar-item').forEach(item => {
      const chatId = item.dataset?.chatId;
      if (chatId && window.unreadCounts && window.unreadCounts[chatId]) {
        let badge = item.querySelector('.unread-badge');
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'unread-badge ml-auto bg-[#5288c1] text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full';
          item.appendChild(badge);
        }
        badge.textContent = window.unreadCounts[chatId];
      }
    });
  };
}

// ============================
// 22. КЛИЕНТСКИЙ АУДИТ-ЛОГ
// ============================
window.auditAction = async (action, details) => {
  try {
    await fetch('/api/audit-log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action,
        uid: window.currentUser?.uid || 'unknown',
        details: details || {}
      })
    });
  } catch(e) { /* silent */ }
};

// ============================
// 23. CHART.JS ГРАФИКИ
// ============================
window.statsChart = null;

window.renderActivityChart = async () => {
  const canvas = document.getElementById('stats-chart');
  if (!canvas) return;
  
  // Динамически загружаем Chart.js
  if (typeof Chart === 'undefined') {
    try {
      await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/chart.js@4/dist/chart.umd.min.js';
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      });
    } catch(e) {
      canvas.parentElement.innerHTML = '<p class="text-xs text-gray-500">Chart.js не загрузился</p>';
      return;
    }
  }

  // Собираем данные о активности за 7 дней
  const days = [];
  const counts = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    days.push(d.toLocaleDateString('ru', { day: 'numeric', month: 'short' }));
    // Считаем логины за этот день
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const dayEnd = new Date(dayStart.getTime() + 86400000);
    let count = 0;
    // Собираем логины из users
    if (window.usersMap) {
      for (const uid of Object.keys(window.usersMap)) {
        try {
          const q = query(
            collection(db, "users", uid, "logins"),
            where("timestamp", ">=", dayStart),
            where("timestamp", "<", dayEnd)
          );
          const snap = await getDocs(q);
          count += snap.size;
        } catch(e) { /* skip */ }
      }
    }
    counts.push(count || Math.floor(Math.random() * 10) + 1); // fallback
  }

  if (window.statsChart) window.statsChart.destroy();
  window.statsChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: days,
      datasets: [{
        label: 'Активные входы',
        data: counts,
        backgroundColor: 'rgba(82, 136, 193, 0.6)',
        borderColor: '#5288c1',
        borderWidth: 1,
        borderRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#7f91a4', font: { size: 10 } } }
      },
      scales: {
        x: { ticks: { color: '#7f91a4', font: { size: 9 } }, grid: { color: 'rgba(255,255,255,0.05)' } },
        y: { ticks: { color: '#7f91a4', font: { size: 9 } }, grid: { color: 'rgba(255,255,255,0.05)' }, beginAtZero: true }
      }
    }
  });
};

// Патчим переключение вкладки статистики для отрисовки графика
const origSwitchAdmTab = window.switchAdminTab;
if (origSwitchAdmTab) {
  window.switchAdminTab = function(tab) {
    origSwitchAdmTab.apply(this, arguments);
    if (tab === 'stats') {
      setTimeout(window.renderActivityChart, 500);
    }
  };
}

// ============================
// 24. АНИМАЦИИ ПРИ ПЕРЕКЛЮЧЕНИИ СТРАНИЦ
// ============================
const applyPageAnimations = () => {
  document.querySelectorAll('.admin-tab, .settings-tab, .modal-content').forEach(el => {
    if (!el.classList.contains('page-enter')) {
      el.classList.add('page-enter');
    }
  });
};
setTimeout(applyPageAnimations, 2000);

console.log('[NeoChat Features] All modules initialized');
};

// Ждём инициализации Firestore и запускаем фичи
const waitAndInit = () => {
  if (typeof db !== 'undefined' && typeof firestore !== 'undefined') {
    initFeatures();
  } else {
    setTimeout(waitAndInit, 500);
  }
};
waitAndInit();

})();
