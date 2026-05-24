const express = require('express');
const mongoose = require('mongoose'); 
const bcrypt = require('bcrypt');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs/promises');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'login.html'));
});
app.use(express.static(__dirname, { index: false }));

mongoose.connect('mongodb://localhost:27017/registrationDB', { serverSelectionTimeoutMS: 3000 })
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

const touristSpotSchema = new mongoose.Schema({
  name: String,
  city: String,
  category: String,
  description: String
});
const TouristSpot = mongoose.model('TouristSpot', touristSpotSchema);

const userSchema = new mongoose.Schema({
  username: String,
  email: String,
  password: String,
  location: String,
  bio: String,
  profilePic: String
});
const User = mongoose.model('User', userSchema);

const packageSchema = new mongoose.Schema({
  username: String,
  city: String,
  startDate: String,
  endDate: String
});
const TourismPackage = mongoose.model('TourismPackage', packageSchema);

const busSchema = new mongoose.Schema({
  name: String,
  from: String,
  to: String,
  time: String,
  type: String,
  price: Number
});
const Bus = mongoose.model('Bus', busSchema);

const flightSchema = new mongoose.Schema({
  flightNumber: String,
  airline: String,
  from: String,
  to: String,
  departureTime: String,
  arrivalTime: String,
  date: String,
  class: String,
  availableSeats: [String],
  price: Number
});
const Flight = mongoose.model('Flight', flightSchema);

const trainSchema = new mongoose.Schema({
  trainNumber: String,
  name: String,
  from: String,
  to: String,
  departureTime: String,
  arrivalTime: String,
  duration: String,
  class: String,
  price: Number
});
const Train = mongoose.model('Train', trainSchema);

const restaurantSchema = new mongoose.Schema({
  name: String,
  city: String,
  cuisine: String,
  rating: Number
});
const Restaurant = mongoose.model('Restaurant', restaurantSchema);

const busBookingSchema = new mongoose.Schema({
  username: String,
  busName: String,
  from: String,
  to: String,
  date: String,
  time: String,
  type: String,
  seats: [Number],
  price: Number,
  status: { type: String, default: 'Confirmed' },
  bookedAt: { type: Date, default: Date.now }
});
const BusBooking = mongoose.model('BusBooking', busBookingSchema);

const flightBookingSchema = new mongoose.Schema({
  flight: Object,
  passengers: Array,
  bookingDate: Date
});
const FlightBooking = mongoose.model('FlightBooking', flightBookingSchema);

const trainBookingSchema = new mongoose.Schema({
  username: String,
  train: Object,
  passengers: Array,
  bookingDate: Date
});
const TrainBooking = mongoose.model('TrainBooking', trainBookingSchema);

const travelHistorySchema = new mongoose.Schema({
  username: String,
  transport: String,
  from: String,
  to: String,
  date: String,
  seats: [Number],
  recordedAt: { type: Date, default: Date.now },
  details: Object,
  passengers: Array
});
const TravelHistory = mongoose.model('TravelHistory', travelHistorySchema);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

const localUsersFile = path.join(__dirname, 'travelora-users.json');
const cityPairs = [
  ['Chennai', 'Coimbatore'],
  ['Chennai', 'Madurai'],
  ['Chennai', 'Tiruchirappalli'],
  ['Coimbatore', 'Madurai'],
  ['Madurai', 'Salem'],
  ['Tiruchirappalli', 'Thanjavur'],
  ['Salem', 'Vellore'],
  ['Chennai', 'Vellore']
];
const restaurantFallbacks = [
  { name: 'Marina Grand Hotel', city: 'Chennai', cuisine: 'South Indian', rating: 4.5 },
  { name: 'Annapoorna Residency', city: 'Coimbatore', cuisine: 'Vegetarian', rating: 4.4 },
  { name: 'Temple View Palace', city: 'Madurai', cuisine: 'South Indian', rating: 4.3 },
  { name: 'Cauvery Comfort Stay', city: 'Tiruchirappalli', cuisine: 'Multi Cuisine', rating: 4.2 },
  { name: 'Salem Spice Inn', city: 'Salem', cuisine: 'Indian', rating: 4.1 },
  { name: 'Thanjai Heritage Hotel', city: 'Thanjavur', cuisine: 'Tamil', rating: 4.3 },
  { name: 'Vellore Royal Rooms', city: 'Vellore', cuisine: 'Multi Cuisine', rating: 4.0 }
];
const spotFallbacks = [
  { name: 'Marina Beach', city: 'Chennai', category: 'Beach', description: 'A long urban beach and evening hangout.' },
  { name: 'Meenakshi Amman Temple', city: 'Madurai', category: 'Temple', description: 'Historic temple famous for its towers and sculptures.' },
  { name: 'Brihadeeswarar Temple', city: 'Thanjavur', category: 'Heritage', description: 'UNESCO-listed Chola temple architecture.' },
  { name: 'Yercaud Hills', city: 'Salem', category: 'Hill Station', description: 'Cool hill destination near Salem.' },
  { name: 'Vellore Fort', city: 'Vellore', category: 'Fort', description: 'Large 16th-century fort with a moat.' }
];

function dbReady() {
  return mongoose.connection.readyState === 1;
}

function sameCity(a, b) {
  return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
}

function matchesRoute(item, from, to) {
  return sameCity(item.from, from) && sameCity(item.to, to);
}

function expandRoutes(factory) {
  return cityPairs.flatMap(([from, to], index) => [
    factory(from, to, index),
    factory(to, from, index + cityPairs.length)
  ]);
}

const fallbackBuses = expandRoutes((from, to, index) => ({
  name: ['TN Express Travels', 'Travelora Deluxe', 'BlueLine Tourist', 'GreenWay Bus'][index % 4],
  from,
  to,
  time: ['06:30', '09:45', '14:20', '20:15'][index % 4],
  type: ['AC Sleeper', 'AC Seater', 'Non-AC Seater', 'Volvo Multi Axle'][index % 4],
  price: 450 + (index % 5) * 120
}));

const fallbackFlights = expandRoutes((from, to, index) => ({
  flightNumber: `TV${120 + index}`,
  airline: ['Travelora Air', 'Indigo Connect', 'Sky Tamil'][index % 3],
  from,
  to,
  departureTime: ['07:15', '11:35', '16:05', '21:10'][index % 4],
  arrivalTime: ['08:30', '12:50', '17:20', '22:25'][index % 4],
  class: ['Economy', 'Premium Economy'][index % 2],
  availableSeats: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
  price: 2400 + (index % 6) * 350
}));

const fallbackTrains = expandRoutes((from, to, index) => ({
  trainNumber: `${12600 + index}`,
  name: ['Tamil Nadu Express', 'Kaveri Intercity', 'Pandian Superfast', 'Cheran Express'][index % 4],
  from,
  to,
  departureTime: ['05:40', '10:10', '15:30', '22:00'][index % 4],
  arrivalTime: ['09:20', '13:50', '19:10', '03:30'][index % 4],
  duration: ['3h 40m', '4h 10m', '5h 05m', '6h 00m'][index % 4],
  class: ['2S', 'CC', 'SL', '3A'][index % 4],
  price: 180 + (index % 5) * 90
}));

async function readLocalUsers() {
  try {
    return JSON.parse(await fs.readFile(localUsersFile, 'utf8'));
  } catch {
    return [];
  }
}

async function writeLocalUsers(users) {
  await fs.writeFile(localUsersFile, JSON.stringify(users, null, 2));
}

async function saveIfDbReady(model) {
  if (!dbReady()) return null;
  return model.save();
}

async function findLocalUser(identifier) {
  const normalized = String(identifier || '').trim().toLowerCase();
  return (await readLocalUsers()).find(user =>
    String(user.username || '').toLowerCase() === normalized ||
    String(user.email || '').toLowerCase() === normalized
  );
}

async function upsertLocalUser(userData) {
  const users = await readLocalUsers();
  const index = users.findIndex(user =>
    user.username === userData.username || user.email === userData.email
  );

  if (index === -1) {
    users.push(userData);
  } else {
    users[index] = { ...users[index], ...userData };
  }

  await writeLocalUsers(users);
}

app.post('/register', async (req, res) => {
  const { username, email, password } = req.body;

  try {
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email, and password are required' });
    }

    const existingDbUser = dbReady()
      ? await User.findOne({ $or: [{ username }, { email }] })
      : null;
    const existingLocalUser = await findLocalUser(username) || await findLocalUser(email);
    const existingUser = existingDbUser || existingLocalUser;

    if (existingUser) {
      return res.status(400).json({ error: 'Username or Email already registered' });
    }

    const hashed = await bcrypt.hash(password, 10);

    if (dbReady()) {
      const user = new User({ username, email, password: hashed });
      await user.save();
    }
    await upsertLocalUser({ username, email, password: hashed, location: '', bio: '', profilePic: '' });

    res.status(201).json({ message: 'User registered successfully' });

  } catch (err) {
    console.error('❌ Registration error:', err);
    res.status(500).json({ error: 'Registration failed due to server error' });
  }
});

app.post('/login', async (req, res) => {
  const { identifier, password } = req.body;
  try {
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Username/email and password are required' });
    }

    const dbUser = dbReady()
      ? await User.findOne({ $or: [{ username: identifier }, { email: identifier }] })
      : null;
    const user = dbUser || await findLocalUser(identifier);

    if (!user) return res.status(400).json({ error: 'Invalid username or email' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: 'Incorrect password' });

    res.json({ message: 'Login successful', username: user.username });
  } catch (err) {
    res.status(500).json({ error: 'Server error during login' });
  }
});

app.post('/update-profile', upload.single('profilePic'), async (req, res) => {
  const { username, location, bio } = req.body;
  const profilePic = req.file ? `/uploads/${req.file.filename}` : undefined;

  try {
    const updateFields = { location, bio };
    if (profilePic) updateFields.profilePic = profilePic;

    let user;
    if (dbReady()) {
      user = await User.findOneAndUpdate(
        { username },
        { $set: updateFields },
        { new: true }
      );
    }

    const localUser = await findLocalUser(username);
    if (localUser) {
      user = { ...localUser, ...updateFields };
      await upsertLocalUser(user);
    } else if (!user && username) {
      user = { username, email: '', password: '', ...updateFields };
      await upsertLocalUser(user);
    }

    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({ message: 'Profile updated', user });
  } catch (err) {
    res.status(500).json({ error: 'Error updating profile' });
  }
});

app.get('/user-profile', async (req, res) => {
  const { username } = req.query;
  try {
    const dbUser = dbReady() ? await User.findOne({ username }) : null;
    const user = dbUser || await findLocalUser(username);

    res.json({
      username: user?.username || username,
      location: user?.location || '',
      bio: user?.bio || '',
      profilePic: user?.profilePic || ''
    });
  } catch (err) {
    res.json({ username, location: '', bio: '', profilePic: '' });
  }
});

app.get('/buses', async (req, res) => {
  const { from, to } = req.query;
  try {
    const buses = dbReady() ? await Bus.find({ from, to }) : [];
    res.json(buses.length ? buses : fallbackBuses.filter(bus => matchesRoute(bus, from, to)));
  } catch (err) {
    res.json(fallbackBuses.filter(bus => matchesRoute(bus, from, to)));
  }
});

app.get('/flights', async (req, res) => {
  const { from, to } = req.query;
  try {
    const flights = dbReady() ? await Flight.find({ from, to }) : [];
    res.json(flights.length ? flights : fallbackFlights.filter(flight => matchesRoute(flight, from, to)));
  } catch (err) {
    res.json(fallbackFlights.filter(flight => matchesRoute(flight, from, to)));
  }
});

app.get('/api/trains', async (req, res) => {
  const { from, to } = req.query;
  try {
    const trains = dbReady() ? await Train.find({ from, to }) : [];
    res.json(trains.length ? trains : fallbackTrains.filter(train => matchesRoute(train, from, to)));
  } catch (err) {
    res.json(fallbackTrains.filter(train => matchesRoute(train, from, to)));
  }
});

app.post('/api/book-flight', async (req, res) => {
  const { flight, passengers, bookingDate } = req.body;
  try {
    const booking = new FlightBooking({ flight, passengers, bookingDate });
    await saveIfDbReady(booking);

    const history = new TravelHistory({
      username: 'Guest',
      transport: 'flight',
      from: flight.from,
      to: flight.to,
      date: flight.date,
      seats: [],
      details: flight,
      passengers
    });
    await saveIfDbReady(history);

    res.json({ success: true, booking });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to save flight booking' });
  }
});

app.post('/api/book-train', async (req, res) => {
  const { username, train, passengers, bookingDate } = req.body;
  try {
    const booking = new TrainBooking({ username, train, passengers, bookingDate });
    await saveIfDbReady(booking);

    const history = new TravelHistory({
      username: username || 'Guest',
      transport: 'train',
      from: train.from,
      to: train.to,
      date: train.date || '',
      seats: [],
      details: train,
      passengers
    });
    await saveIfDbReady(history);

    res.json({ success: true, booking });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to save train booking' });
  }
});

app.post('/save-bus-booking', async (req, res) => {
  const { username, busName, from, to, date, time, type, seats, price } = req.body;
  try {
    const booking = new BusBooking({ username, busName, from, to, date, time, type, seats, price });
    await saveIfDbReady(booking);

    const history = new TravelHistory({ username, transport: 'bus', from, to, date, seats });
    await saveIfDbReady(history);

    res.status(201).json({ message: 'Bus booking saved successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save bus booking' });
  }
});

app.get('/restaurants', async (req, res) => {
  const { city, preference } = req.query;
  try {
    const query = { city, cuisine: new RegExp(preference, 'i') };
    const restaurants = dbReady() ? await Restaurant.find(query).limit(50) : [];
    const source = restaurants.length ? restaurants : restaurantFallbacks.filter(r => {
      const cityMatches = !city || sameCity(r.city, city);
      const preferenceMatches = !preference || r.cuisine.toLowerCase().includes(String(preference).toLowerCase());
      return cityMatches && preferenceMatches;
    });
    const results = source.map(r => ({
      name: r.name,
      city: r.city,
      foodType: r.cuisine,
      locationURL: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r.name + ' ' + r.city)}`
    }));
    res.json(results);
  } catch (err) {
    res.json(restaurantFallbacks.filter(r => !city || sameCity(r.city, city)));
  }
});
const carBookingSchema = new mongoose.Schema({
  username: String,
  car: Object,
  passengers: Object,
  from: String,
  to: String,
  pickupDate: String,
  dropDate: String,
  totalPrice: Number,
  bookingDate: { type: Date, default: Date.now }
});
const CarBooking = mongoose.model('CarBooking', carBookingSchema);

app.post('/api/book-car', async (req, res) => {
  const { username, car, passengers, from, to, pickupDate, dropDate, totalPrice } = req.body;

  try {
    const carBooking = new CarBooking({ username, car, passengers, from, to, pickupDate, dropDate, totalPrice });
    await saveIfDbReady(carBooking);

    const history = new TravelHistory({
      username: username || 'Guest',
      transport: 'car',
      from,
      to,
      date: pickupDate,
      seats: [],
      details: car,
      passengers: [passengers]
    });
    await saveIfDbReady(history);

    res.json({ success: true, carBooking });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to save car booking' });
  }
});
app.get('/user-travel-history', async (req, res) => {
  const { username } = req.query;

  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }

  try {
    const history = dbReady() ? await TravelHistory.find({ username }).sort({ recordedAt: -1 }) : [];

    if (!history || history.length === 0) {
      return res.json({ history: [] }); 
    }

    res.json({ history });
  } catch (error) {
    console.error('❌ Travel History Fetch Error:', error);
    res.status(500).json({ error: 'Failed to fetch travel history' });
  }
});
app.post('/hotels/multi', async (req, res) => {
  const { cities } = req.body;

  if (!cities || !Array.isArray(cities)) {
    return res.status(400).json({ error: "Invalid city list" });
  }

  try {
    const restaurants = dbReady() ? await Restaurant.find({ city: { $in: cities } }) : [];
    const source = restaurants.length ? restaurants : restaurantFallbacks.filter(r =>
      cities.some(city => sameCity(city, r.city))
    );

    const hotels = source.map(r => ({
      name: r.name,
      city: r.city,
      location: r.city + " Center",  // You can replace this with real location if available
      phone: "Not Available",       // Dummy phone since restaurant schema doesn’t have it
      foodType: r.cuisine
    }));

    res.json(hotels);
  } catch (err) {
    const hotels = restaurantFallbacks
      .filter(r => cities.some(city => sameCity(city, r.city)))
      .map(r => ({
        name: r.name,
        city: r.city,
        location: r.city + " Center",
        phone: "Not Available",
        foodType: r.cuisine
      }));
    res.json(hotels);
  }
});
app.get('/api/spots', async (req, res) => {
  const city = req.query.city;
  if (!city) return res.status(400).json({ error: 'City is required' });

  try {
    const spots = dbReady() ? await TouristSpot.find({ city: { $regex: new RegExp(city, 'i') } }) : [];
    res.json(spots.length ? spots : spotFallbacks.filter(spot => sameCity(spot.city, city)));
  } catch (err) {
    res.json(spotFallbacks.filter(spot => sameCity(spot.city, city)));
  }
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`✅ Server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
