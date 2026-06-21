const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const app = express();
const PORT = process.env.PORT || 3000;

// Статика — все файлы из корня проекта
app.use(express.static(path.join(__dirname)));
app.use(express.json({ limit: '50mb' }));

// Загрузка больших файлов (>20MB)
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ dest: uploadDir, limits: { fileSize: 200 * 1024 * 1024 } }); // 200MB
app.use('/uploads', express.static(uploadDir));

app.post('/api/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Файл не загружен' });
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ url: fileUrl, filename: req.file.originalname, size: req.file.size });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// API для экспорта БД (только владелец проверяется на клиенте)
app.post('/api/export-db', async (req, res) => {
  try {
    const { data, role } = req.body;
    if (!role || role !== 'owner') {
      return res.status(403).json({ error: 'Доступ запрещён. Только Владелец.' });
    }
    const timestamp = Date.now();
    const filename = `neochat-backup-${timestamp}.json`;
    const filePath = path.join(__dirname, 'backups', filename);
    if (!fs.existsSync(path.join(__dirname, 'backups'))) {
      fs.mkdirSync(path.join(__dirname, 'backups'), { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    res.json({ success: true, filename, path: `/backups/${filename}` });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// API для скачивания бэкапа
app.get('/api/download-backup/:filename', (req, res) => {
  const filePath = path.join(__dirname, 'backups', req.params.filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Файл не найден' });
  }
  res.download(filePath);
});

// API для записи лога аудита
app.post('/api/audit-log', (req, res) => {
  try {
    const { action, uid, details } = req.body;
    const logEntry = JSON.stringify({ timestamp: new Date().toISOString(), action, uid, details }) + '\n';
    fs.appendFileSync(path.join(__dirname, 'audit.log'), logEntry, 'utf-8');
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Экспорт логов аудита
app.get('/api/audit-logs', (req, res) => {
  const logPath = path.join(__dirname, 'audit.log');
  if (!fs.existsSync(logPath)) {
    return res.json({ logs: [] });
  }
  const content = fs.readFileSync(logPath, 'utf-8');
  const lines = content.split('\n').filter(Boolean).map(l => {
    try { return JSON.parse(l); } catch(e) { return null; }
  }).filter(Boolean);
  res.json({ logs: lines.reverse().slice(0, 500) });
});

// Все остальные маршруты -> index.html (SPA)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`NeoChat Server running on http://localhost:${PORT}`);
});
