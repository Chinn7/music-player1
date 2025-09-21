const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// --- In-memory DB for demo ---
let tracks = []; // {id, title, artist, genre, filename}
let playlists = {}; // {name: [trackId,...]}

// --- File Upload Setup ---
const uploadDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

// --- Middleware ---
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- API Routes ---
// Upload music files
app.post('/api/upload', upload.array('music', 10), (req, res) => {
  const files = req.files;
  files.forEach(file => {
    const { originalname, filename } = file;
    tracks.push({
      id: tracks.length,
      title: originalname.replace(/\.[^/.]+$/, ""),
      artist: "Unknown",
      genre: "Unknown",
      filename
    });
  });
  res.json({ success: true, tracks });
});

// List all tracks
app.get('/api/tracks', (req, res) => {
  res.json(tracks);
});

// Get music file (stream)
app.get('/api/music/:filename', (req, res) => {
  const filePath = path.join(uploadDir, req.params.filename);
  res.sendFile(filePath);
});

// Playlist CRUD
app.post('/api/playlists', (req, res) => {
  const { name } = req.body;
  if (!playlists[name]) playlists[name] = [];
  res.json({ success: true, playlists });
});

app.get('/api/playlists', (req, res) => {
  res.json(playlists);
});

app.post('/api/playlists/:name/add', (req, res) => {
  const { trackId } = req.body;
  if (playlists[req.params.name] && tracks[trackId]) {
    playlists[req.params.name].push(trackId);
    res.json({ success: true, playlists });
  } else {
    res.status(400).json({ error: 'Invalid playlist or track' });
  }
});

// --- Start server ---
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));