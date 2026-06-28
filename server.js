const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;
const DB_FILE = path.join(__dirname, 'mtl_database.json');

app.use(cors());
app.use(express.json());

// دالة جلب البيانات من الملف الصلب بالسيرفر
const loadData = () => {
  try {
    if (!fs.existsSync(DB_FILE)) {
      return { vehicles: [], invoices: [] };
    }
    const data = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return { vehicles: [], invoices: [] };
  }
};

// دالة الحفظ الآمن والصلب في ملف JSON
const saveData = (data) => {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error("خطأ في كتابة البيانات:", err);
  }
};

// الروابط البرمجية لجلب وتحديث البيانات
app.get('/api/data', (req, res) => {
  res.json(loadData());
});

app.post('/api/sync', (req, res) => {
  const { vehicles, invoices } = req.body;
  const currentData = loadData();
  
  if (vehicles) currentData.vehicles = vehicles;
  if (invoices) currentData.invoices = invoices;
  
  saveData(currentData);
  res.json({ success: true, message: "تمت المزامنة بنجاح 🟢" });
});

app.listen(PORT, () => {
  console.log(`السيرفر يعمل بنجاح على المنفذ: ${PORT}`);
});