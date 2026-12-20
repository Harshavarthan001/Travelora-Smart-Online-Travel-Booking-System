ravelora – Smart Online Travel Booking System

A full-stack travel planning and multi-mode booking web application built with Node.js, Express.js, MongoDB, and HTML/CSS/JavaScript. Travelora brings transport booking, accommodation, dining discovery, destination planning, and travel history management into a single platform.

Features
User Authentication & Profiles: Registration, login with bcrypt password hashing, profile editing, and avatar uploads via Multer.
Multi-Mode Transport Booking: Search and book flights, trains, buses, and cars, including seat selection, passenger details, and booking status pages.
Hotels & Restaurants: Browse and reserve hotels and discover city restaurants with cuisine and rating details.
Destination Discovery & Trip Planning: Interactive Tamil Nadu tourist spot listings backed by tamil-nadu.geojson and tourist_spots_tamilnadu.csv, plus day-wise itineraries and printable travel checklists.
Travel History: Persists user bookings and trip records in MongoDB for easy tracking.
Tech Stack
Backend: Node.js, Express 5, Mongoose 8, bcrypt, Multer, CORS
Database: MongoDB (registrationDB)
Frontend: HTML5, CSS3, Vanilla JavaScript (36 pages)
Geospatial / Data: GeoJSON, CSV
Architecture Overview
16 REST API endpoints handling authentication, profile updates, transport search, bookings, restaurants, hotels, tourist spots, and travel history.
12 Mongoose schemas (User, TouristSpot, TourismPackage, Bus, Flight, Train, Restaurant, BusBooking, FlightBooking, TrainBooking, TravelHistory, and hotel/car records).
Key API Endpoints
Method	Endpoint	Purpose
POST	/register, /login	User signup and authentication
GET / POST	/user-profile, /update-profile	Retrieve and update user profile
GET	/buses, /flights, /api/trains	Search available transport options
POST	/save-bus-booking, /api/book-flight, /api/book-train, /api/book-car	Create transport bookings
POST	/hotels/multi	Hotel booking handler
GET	/restaurants, /api/spots	Browse restaurants and tourist spots
GET	/user-travel-history	Retrieve past user bookings
Getting Started
Prerequisites
Node.js (v18+)
MongoDB running locally on mongodb://localhost:27017
Installation & Run
bash
git clone https://github.com/Harshavarthan001/Travelora-Smart-Online-Travel-Booking-System.git
cd Travelora-Smart-Online-Travel-Booking-System
npm install
npm start

Then open http://localhost:5000 in your browser (or launch start-travelora.bat on Windows).

License

This project is open for educational and portfolio use.
