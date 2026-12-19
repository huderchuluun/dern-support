// Серверийг эхлүүлэх цэг
const fs = require('fs');
const path = require('path');
const { open } = require('./src/db');
const { seed } = require('./src/seed');
const { createApp } = require('./src/app');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);
const db = open();
if (seed(db)) console.log('Жишээ өгөгдөл үүсгэлээ');
const PORT = process.env.PORT || 3000;
createApp(db).listen(PORT, () => console.log(`Dern-Support http://localhost:${PORT} дээр ажиллаж байна`));
