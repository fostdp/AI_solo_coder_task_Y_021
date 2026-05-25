const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(express.static('public'));

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR);
}

const CLIMATE_FILE = path.join(DATA_DIR, 'climate-data.json');
const RING_IMAGE_FILE = path.join(DATA_DIR, 'ring-images.json');

function readData(filePath) {
  if (fs.existsSync(filePath)) {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  }
  return [];
}

function writeData(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

app.get('/api/climate', (req, res) => {
  const data = readData(CLIMATE_FILE);
  res.json(data);
});

app.post('/api/climate', (req, res) => {
  const { id, years, name, timestamp, growthModel, species } = req.body;
  const data = readData(CLIMATE_FILE);
  const newEntry = {
    id: id || Date.now().toString(),
    name: name || `模拟-${Date.now()}`,
    years,
    growthModel: growthModel || 'pine',
    species: species || '松树',
    timestamp: timestamp || new Date().toISOString()
  };
  data.push(newEntry);
  writeData(CLIMATE_FILE, data);
  res.json(newEntry);
});

app.delete('/api/climate/:id', (req, res) => {
  let data = readData(CLIMATE_FILE);
  data = data.filter(item => item.id !== req.params.id);
  writeData(CLIMATE_FILE, data);
  res.json({ success: true });
});

app.get('/api/ring-images', (req, res) => {
  const data = readData(RING_IMAGE_FILE);
  res.json(data);
});

app.post('/api/ring-images', (req, res) => {
  const { id, imageData, climateId, timestamp, resolution, species, scale, quality } = req.body;
  const data = readData(RING_IMAGE_FILE);
  const newEntry = {
    id: id || Date.now().toString(),
    imageData,
    climateId,
    resolution: resolution || '1000x1000',
    species: species || '松树',
    scale: scale || 2,
    quality: quality || 'high',
    timestamp: timestamp || new Date().toISOString()
  };
  data.push(newEntry);
  writeData(RING_IMAGE_FILE, data);
  res.json(newEntry);
});

app.delete('/api/ring-images/:id', (req, res) => {
  let data = readData(RING_IMAGE_FILE);
  data = data.filter(item => item.id !== req.params.id);
  writeData(RING_IMAGE_FILE, data);
  res.json({ success: true });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🌳 树木年轮生长模拟服务器运行在 http://localhost:${PORT}`);
});
