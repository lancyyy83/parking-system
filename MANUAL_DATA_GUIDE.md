# Manual Data Entry Guide

## ✅ Yes, you can manually add data and it will work!

The system is designed to work with manually edited JSON files. Here's everything you need to know:

## How It Works

1. **Edit JSON files** in `backend/data/`
2. **Reload data** (restart server or call API)
3. **Data appears** in the application immediately

## Quick Steps

### 1. Edit the JSON File

Open `backend/data/vehicles.json` and add your vehicle:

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
    "plateNumber": "NEW 1234",
    "brand": "Honda",
    "model": "Civic",
    "color": "Black",
    "slot": "B1-02",
    "entryTime": "2026-03-05T10:00:00.000Z",
    "remarks": null
  }
]
```

### 2. Reload the Data

**Option A: Restart Server**
```bash
# Stop server (Ctrl+C) and restart
cd backend
npm start
```

**Option B: Use API**
```bash
POST http://localhost:5000/api/reload-data
```

### 3. Verify It Works

- Check dashboard: Your vehicle appears
- Check parking map: Slot shows as occupied
- Check check-out: Vehicle appears in list

## Validation & Safety

✅ **Automatic Validation**
- Invalid entries are skipped (with warnings)
- Valid entries still load
- System won't break from bad data

✅ **Error Messages**
- Console shows validation errors
- Invalid entries are logged
- You know exactly what's wrong

✅ **Data Validation Endpoint**
```bash
GET http://localhost:5000/api/validate-data
```

Returns:
- List of errors (if any)
- List of warnings (if any)
- Summary of data

## What Gets Validated

- ✅ Required fields present
- ✅ Slot format correct (e.g., `B1-01`)
- ✅ Vehicle type valid (`Motorcycle`, `Car`, `Van`, `Truck`)
- ✅ JSON syntax correct
- ✅ Slot exists in system
- ⚠️ Duplicate parked vehicles (warns but allows)

## Example: Complete Workflow

1. **Edit** `backend/data/vehicles.json`
2. **Save** the file
3. **Reload**: `POST /api/reload-data` or restart server
4. **Validate**: `GET /api/validate-data` (optional)
5. **Check**: View dashboard to see your vehicle

## Files You Can Edit

- `backend/data/vehicles.json` - Add/modify parked vehicles
- `backend/data/history.json` - Add/modify completed sessions

## Documentation

- **Format Guide**: `backend/data/DATA_FORMAT.md`
- **Step-by-Step Example**: `backend/data/EXAMPLE_ADD_VEHICLE.md`
- **Quick Reference**: `backend/data/README.md`

## Common Questions

**Q: Will it break if I make a mistake?**  
A: No! Invalid entries are skipped, valid ones still load.

**Q: Do I need to restart the server?**  
A: Yes, or call `POST /api/reload-data` after editing files.

**Q: Can I edit while server is running?**  
A: Yes, but you need to reload for changes to take effect.

**Q: What if I use a wrong slot?**  
A: You'll get a warning, but the system continues working.

**Q: Can I delete entries?**  
A: Yes! Just remove them from the JSON array and reload.

## Tips

1. **Use a JSON validator** before saving
2. **Check slot availability** - don't use occupied slots
3. **Use unique IDs** - avoid duplicates
4. **Validate first** - use `/api/validate-data` endpoint
5. **Test with one entry** before adding many

## Need Help?

- Check validation endpoint: `GET /api/validate-data`
- Check server console for warnings
- See `backend/data/DATA_FORMAT.md` for format details

---

**Bottom line**: Yes, manually adding data works perfectly! The system validates everything and handles errors gracefully. 🎉
