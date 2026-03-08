# ParkSmart Parking Management System

A comprehensive parking management system with real-time dashboard, vehicle check-in/check-out, parking map visualization, history tracking, and analytics.

## Features

- **Dashboard**: Real-time overview with metrics, parked vehicles, and zone status
- **Check-In**: 3-step vehicle registration process (Vehicle Info → Select Slot → Confirm)
- **Check-Out**: Vehicle exit processing with payment handling
- **Parking Map**: Visual layout of all parking spaces across zones and levels
- **History**: Complete session history with filtering and export
- **Reports & Analytics**: Revenue tracking, KPIs, and visual charts

## Tech Stack

### Frontend
- React 19 with TypeScript
- Vite for build tooling
- Tailwind CSS for styling
- React Router for navigation
- Axios for API calls
- Lucide React for icons

### Backend
- Node.js with Express
- In-memory data store (can be replaced with PostgreSQL)
- RESTful API architecture

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### Installation

1. **Install frontend dependencies:**
```bash
npm install
```

2. **Install backend dependencies:**
```bash
cd backend
npm install
```

### Running the Application

1. **Start the backend server:**
```bash
cd backend
npm start
```
The backend will run on `http://localhost:5000`

2. **Start the frontend development server:**
```bash
npm run dev
```
The frontend will run on `http://localhost:5173` (or the port Vite assigns)

### Building for Production

**Frontend:**
```bash
npm run build
```

**Backend:**
The backend is ready to deploy. For production, consider:
- Replacing in-memory storage with a database (PostgreSQL)
- Adding authentication and authorization
- Implementing proper error handling and logging
- Adding environment variables for configuration

## Static Data Storage

The system uses JSON files for data storage (no database required). Data persists across server restarts.

### Data Files Location
- `backend/data/vehicles.json` - Currently parked vehicles
- `backend/data/history.json` - Completed parking sessions

### Adding Static Data

#### Method 1: Use the Sample Data Script
```bash
cd backend
node scripts/add-sample-data.js
```
This will add sample vehicles and history entries. Then restart the server or call `POST /api/reload-data`.

#### Method 2: Manually Edit JSON Files

You can manually edit the JSON files in `backend/data/` to add vehicles or history:

1. **Add a parked vehicle**: Edit `backend/data/vehicles.json`
   ```json
   {
     "id": "v4",
     "vehicleType": "Car",
     "plateNumber": "NEW 1234",
     "brand": "Honda",
     "model": "Civic",
     "color": "Black",
     "slot": "B1-02",
     "entryTime": "2026-03-05T10:00:00.000Z",
     "remarks": null
   }
   ```

2. **Add history entry**: Edit `backend/data/history.json`
   ```json
   {
     "id": "h4",
     "dateTime": "2026-03-05T12:00:00.000Z",
     "plateNumber": "OLD 5678",
     "vehicleType": "Motorcycle",
     "slot": "A1-10",
     "duration": "1 hr 30 mins",
     "fee": 50.0,
     "paymentMethod": "Cash",
     "status": "Completed"
   }
   ```

3. **Reload data**: After editing files, call `POST /api/reload-data` or restart the server
4. **Validate data**: Check `GET /api/validate-data` to ensure your data is valid

### Data Format

See `backend/data/DATA_FORMAT.md` for complete format specifications including:
- Required and optional fields
- Slot format rules
- Vehicle type options
- Common issues and solutions
- Validation rules

#### Method 3: Use the API
- Check in vehicles via `POST /api/vehicles/check-in`
- Check out vehicles via `POST /api/vehicles/:id/check-out`
- All changes are automatically saved to JSON files

## API Endpoints

### Dashboard
- `GET /api/dashboard` - Get dashboard statistics and data

### Slots
- `GET /api/slots/available?vehicleType={type}` - Get available slots for vehicle type
- `GET /api/slots?level={level}` - Get all slots for a specific level

### Vehicles
- `POST /api/vehicles/check-in` - Check in a vehicle
- `GET /api/vehicles/parked` - Get all currently parked vehicles
- `POST /api/vehicles/:id/check-out` - Check out a vehicle

### History
- `GET /api/history` - Get parking session history

### Reports
- `GET /api/reports` - Get analytics and reports data

### Utilities
- `GET /api/status` - Get server status and data file info
- `POST /api/reload-data` - Reload data from JSON files (after manual edits)
- `GET /api/validate-data` - Validate all data and check for errors/warnings

## Project Structure

```
parking-system/
├── src/
│   ├── components/       # Reusable components (Navbar, Footer, Layout)
│   ├── pages/            # Page components
│   │   ├── Dashboard/
│   │   ├── CheckIn/
│   │   ├── CheckOut/
│   │   ├── ParkingMap/
│   │   ├── History/
│   │   └── Reports/
│   ├── App.tsx           # Main app component with routes
│   └── main.tsx          # Entry point
├── backend/
│   └── index.js          # Express server and API routes
└── public/               # Static assets
```

## Parking Zones

The system supports 4 zones across 3 levels:

- **Zone A**: Motorcycles (60 slots total - 20 per level)
- **Zone B**: Cars (60 slots total - 20 per level)
- **Zone C**: Cars & Vans (45 slots total - 15 per level)
- **Zone D**: Vans & Trucks (45 slots total - 15 per level)

**Total Capacity**: 210 parking spaces

## Pricing Structure

- **Motorcycle**: ₱20 first hour, ₱20 per additional hour
- **Car**: ₱40 first hour, ₱40 per additional hour
- **Van**: ₱60 first hour, ₱60 per additional hour
- **Truck**: ₱80 first hour, ₱80 per additional hour

## Payment Methods

- Cash
- Gcash
- PayMaya
- Credit Card

## License

© 2026 ParkSmart. All rights reserved.
