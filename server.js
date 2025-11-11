const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const bcrypt = require('bcrypt');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Ensure folders exist
const usersFile = path.join(__dirname, 'users.json');
if (!fs.existsSync(usersFile)) fs.writeFileSync(usersFile, '{}');

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, file.originalname)
});
const upload = multer({ storage });

// --- Authentication endpoints ---

// Sign up
app.post('/signup', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Missing username/password' });

  const users = JSON.parse(fs.readFileSync(usersFile));
  if (users[username]) return res.status(400).json({ error: 'User exists' });

  const hash = await bcrypt.hash(password, 10);
  users[username] = { password: hash };
  fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
  res.json({ success: true });
});

// Sign in
app.post('/signin', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Missing username/password' });

  const users = JSON.parse(fs.readFileSync(usersFile));
  if (!users[username]) return res.status(400).json({ error: 'User not found' });

  const match = await bcrypt.compare(password, users[username].password);
  if (!match) return res.status(400).json({ error: 'Wrong password' });

  res.json({ success: true, username });
});

// --- Game upload endpoints ---

app.post('/upload', upload.single('gameFile'), (req, res) => {
  res.json({ success: true, filename: req.file.originalname });
});

app.get('/games', (req, res) => {
  fs.readdir(uploadDir, (err, files) => {
    if (err) return res.json([]);
    res.json(files);
  });
});

// Start server
app.listen(PORT, () => console.log(`OrbitPlay backend running on port ${PORT}`));
