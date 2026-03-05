# Data Format Guide

This guide explains the exact format required for manually adding data to the JSON files.

## Vehicles Format (`vehicles.json`)

A vehicle represents a currently parked vehicle (one that hasn't been checked out yet).

### Required Fields:
- `id` (string): Unique identifier, e.g., "v1", "v2", "v100"
- `vehicleType` (string): Must be one of: "Motorcycle", "Car", "Van", "Truck"
- `plateNumber` (string): License plate number, e.g., "ABC 1234"
- `slot` (string): Parking slot ID in format `{Zone}{Level}-{Number}`, e.g., "B1-01", "A1-05", "D2-15"
  - Zone: A, B, C, or D
  - Level: 1, 2, or 3
  - Number: 01-20 (Zone A & B) or 01-15 (Zone C & D)
- `entryTime` (string): ISO 8601 date string, e.g., "2026-03-05T10:00:00.000Z"

### Optional Fields:
- `brand` (string): Vehicle brand, e.g., "Toyota"
- `model` (string): Vehicle model, e.g., "Vios"
- `color` (string): Vehicle color, e.g., "Silver"
- `remarks` (string | null): Any additional notes

### Example:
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

### Notes:
- Vehicles without `exitTime` are considered "parked"
- If a vehicle has `exitTime`, it's already checked out and won't appear in the dashboard
- Slot IDs must match existing slots (see slot format below)
- Entry time should be in the past (relative to current time)

## History Format (`history.json`)

A history entry represents a completed parking session (vehicle that has been checked out).

### Required Fields:
- `id` (string): Unique identifier, e.g., "h1", "h2", "h100"
- `dateTime` (string): ISO 8601 date string of when checkout occurred
- `plateNumber` (string): License plate number
- `vehicleType` (string): Must be one of: "Motorcycle", "Car", "Van", "Truck"
- `slot` (string): Parking slot ID (same format as vehicles)
- `duration` (string): Human-readable duration, e.g., "2 hrs 4 mins", "45 mins", "3 hrs"
- `fee` (number): Parking fee in PHP, e.g., 80.0, 120.5
- `paymentMethod` (string): Payment method used, e.g., "Cash", "Gcash", "PayMaya", "Credit Card"
- `status` (string): Usually "Completed"

### Example:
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

## Slot Format

Slots follow this pattern: `{Zone}{Level}-{Number}`

- **Zone A** (Motorcycles): A1-01 to A1-20, A2-01 to A2-20, A3-01 to A3-20
- **Zone B** (Cars): B1-01 to B1-20, B2-01 to B2-20, B3-01 to B3-20
- **Zone C** (Cars & Vans): C1-01 to C1-15, C2-01 to C2-15, C3-01 to C3-15
- **Zone D** (Vans & Trucks): D1-01 to D1-15, D2-01 to D2-15, D3-01 to D3-15

## Validation

After manually editing files, you can:

1. **Restart the server** - Data will be automatically validated and loaded
2. **Call the reload endpoint**: `POST http://localhost:5000/api/reload-data`
3. **Validate your data**: `GET http://localhost:5000/api/validate-data`

Invalid entries will be skipped with warning messages, but valid entries will still be loaded.

## Common Issues

### ❌ Invalid Slot Format
```json
"slot": "B-1"  // Wrong - missing level and proper format
```
✅ Correct: `"slot": "B1-01"`

### ❌ Invalid Vehicle Type
```json
"vehicleType": "SUV"  // Wrong - not in allowed list
```
✅ Correct: `"vehicleType": "Car"`

### ❌ Missing Required Field
```json
{
  "plateNumber": "ABC 1234",
  "slot": "B1-01"
  // Missing: id, vehicleType, entryTime
}
```

### ❌ Duplicate Parked Vehicle
If you add two vehicles with the same plate number and both without `exitTime`, the system will warn you.

## Tips

1. **Use unique IDs**: Make sure each vehicle/history entry has a unique ID
2. **Check slot availability**: A slot can only be occupied by one vehicle at a time
3. **Valid JSON**: Make sure your JSON is properly formatted (use a JSON validator)
4. **ISO Dates**: Use ISO 8601 format for dates: `"2026-03-05T10:00:00.000Z"`
5. **Test first**: Add one entry, reload, and check if it appears correctly
