const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const img = (q, n) => `/images/${n}.jpg`;

const regions = [
  { id: 'himalaya', name: 'Himalaya', state: 'Himachal Pradesh',
    blurb: 'High passes, snow ridgelines and alpine meadows.',
    image: img('himalaya,mountain', 11, 1400, 600),
    treks: [
      { id: 'hampta', name: 'Hampta Pass', days: 5, level: 'Moderate', altitude: '4,270 m', price: 14500, image: img('himalaya,pass', 12) },
      { id: 'triund', name: 'Triund', days: 2, level: 'Easy', altitude: '2,850 m', price: 4500, image: img('dhauladhar,mountain', 13) },
      { id: 'beaskund', name: 'Beas Kund', days: 3, level: 'Easy–Moderate', altitude: '3,700 m', price: 8500, image: img('manali,snow', 14) }
    ] },
  { id: 'uttarakhand', name: 'Uttarakhand', state: 'Garhwal & Kumaon',
    blurb: 'Forest trails, summit camps and valleys in bloom.',
    image: img('uttarakhand,mountain', 21, 1400, 600),
    treks: [
      { id: 'kedarkantha', name: 'Kedarkantha', days: 6, level: 'Easy–Moderate', altitude: '3,800 m', price: 11500, image: img('kedarkantha,snow', 22) },
      { id: 'valley', name: 'Valley of Flowers', days: 6, level: 'Moderate', altitude: '3,658 m', price: 13500, image: img('valley,flowers,mountain', 23) },
      { id: 'roopkund', name: 'Roopkund', days: 8, level: 'Difficult', altitude: '4,800 m', price: 18500, image: img('roopkund,glacier', 24) }
    ] },
  { id: 'maharashtra', name: 'Maharashtra', state: 'Sahyadri range',
    blurb: 'Fort trails, monsoon waterfalls and misty ridges.',
    image: img('sahyadri,fort', 31, 1400, 600),
    treks: [
      { id: 'rajmachi', name: 'Rajmachi Fort', days: 2, level: 'Easy', altitude: '830 m', price: 1800, image: img('fort,green,hill', 32) },
      { id: 'harishchandragad', name: 'Harishchandragad', days: 2, level: 'Moderate', altitude: '1,424 m', price: 2800, image: img('harishchandragad,cliff', 33) },
      { id: 'kalsubai', name: 'Kalsubai', days: 1, level: 'Easy–Moderate', altitude: '1,646 m', price: 1500, image: img('kalsubai,peak', 34) }
    ] }
];

app.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));
app.get('/api/regions', (req, res) => res.json(regions));

app.post('/api/contact', (req, res) => {
  const { name, email, message } = req.body || {};
  if (!name || !email || !message) return res.status(400).json({ error: 'Name, email and message are required.' });
  console.log('Contact:', { name, email, message });
  res.json({ ok: true });
});

app.post('/api/book', (req, res) => {
  const { name, email, trek, date, people } = req.body || {};
  if (!name || !email || !trek || !date || !people) return res.status(400).json({ error: 'Please fill all booking fields.' });
  console.log('Booking:', { name, email, trek, date, people });
  res.json({ ok: true });
});

app.listen(PORT, '0.0.0.0', () => console.log(`Trekora running on port ${PORT}`));
