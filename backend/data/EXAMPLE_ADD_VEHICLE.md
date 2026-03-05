# Example: Manually Adding a Vehicle

This is a step-by-step example of manually adding a parked vehicle.

## Step 1: Open the vehicles.json file

Open `backend/data/vehicles.json` in your text editor.

## Step 2: Add your vehicle entry

Add a new vehicle object to the array. Here's an example:

```json
[
  {
    "id": "v1",
    "vehicleType": "Car",
    "plateNumber": "ABC 1234",
    "brand": "Toyota",
    "model": "Vios",
    "color": "Silver",
    "slot": "B1-01",
    "entryTime": "2026-03-05T06:25:00.000Z",
    "remarks": null
  },
  {
    "id": "v4",
    "vehicleType": "Car",
    "plateNumber": "NEW 9999",
    "brand": "Mazda",
    "model": "CX-5",
    "color": "Blue",
    "slot": "B1-03",
    "entryTime": "2026-03-05T11:30:00.000Z",
    "remarks": "VIP customer"
  }
]
```

## Step 3: Save the file

Save the file with valid JSON syntax.

## Step 4: Reload the data

You have two options:

### Option A: Restart the server
```bash
# Stop the server (Ctrl+C) and restart
cd backend
npm start
```

### Option B: Call the reload API
```bash
# Using curl
curl -X POST http://localhost:5000/api/reload-data

# Or using a REST client like Postman/Insomnia
POST http://localhost:5000/api/reload-data
```

## Step 5: Verify it worked

1. Check the dashboard: `http://localhost:5173/dashboard`
2. Your new vehicle should appear in the "Currently Parked Vehicles" section
3. The slot B1-03 should show as occupied on the Parking Map

## Step 6: Validate (Optional)

Check if there are any issues:
```bash
GET http://localhost:5000/api/validate-data
```

## Common Mistakes to Avoid

❌ **Wrong slot format**: `"slot": "B-3"` → ✅ `"slot": "B1-03"`
❌ **Invalid vehicle type**: `"vehicleType": "SUV"` → ✅ `"vehicleType": "Car"`
❌ **Missing comma**: Forgot comma between array items
❌ **Invalid JSON**: Missing quotes, brackets, etc.
❌ **Duplicate slot**: Two vehicles using the same slot
❌ **Future entry time**: Entry time in the future (should be in the past)

## Quick Reference

- **Valid slots**: A1-01 to A3-20, B1-01 to B3-20, C1-01 to C3-15, D1-01 to D3-15
- **Valid vehicle types**: "Motorcycle", "Car", "Van", "Truck"
- **Date format**: ISO 8601, e.g., "2026-03-05T11:30:00.000Z"
- **ID format**: Use unique IDs like "v4", "v5", "v100"

## Need Help?

- Check `DATA_FORMAT.md` for detailed format specifications
- Use `GET /api/validate-data` to check for errors
- Check server console for validation warnings
