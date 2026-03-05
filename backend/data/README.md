# Static Data Files

This directory contains JSON files that store the application data. You can manually edit these files to add, modify, or remove data.

## Files

- `vehicles.json` - Currently parked vehicles (vehicles without `exitTime` are considered parked)
- `history.json` - Completed parking sessions (check-out history)
- `DATA_FORMAT.md` - Detailed format guide for manual data entry

## Quick Start

### Adding a Parked Vehicle

Edit `vehicles.json` and add a new entry:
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

### Adding History

Edit `history.json` and add a new entry:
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

## After Editing

1. **Restart the server** - Data will be automatically validated and loaded
2. **Or call reload endpoint**: `POST http://localhost:5000/api/reload-data`
3. **Validate your data**: `GET http://localhost:5000/api/validate-data`

## Important Notes

- ✅ Data is automatically validated when loaded
- ✅ Invalid entries are skipped with warnings (valid entries still load)
- ✅ Slot format: `{Zone}{Level}-{Number}` (e.g., `B1-01`, `A1-05`)
- ✅ Vehicle types: "Motorcycle", "Car", "Van", "Truck"
- ✅ Use ISO 8601 format for dates: `"2026-03-05T10:00:00.000Z"`
- ✅ IDs must be unique
- ✅ See `DATA_FORMAT.md` for complete format specifications

## Validation

The system automatically validates:
- Required fields are present
- Slot format is correct
- Vehicle types are valid
- JSON syntax is correct

Invalid entries will be logged to the console but won't break the system.
