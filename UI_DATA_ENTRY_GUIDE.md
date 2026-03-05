# UI Data Entry Guide

## ✅ Yes! You can now add data directly through the UI!

The system now includes a **"Manage Data"** page where you can manually add vehicles and history entries through forms - no file editing required!

## How to Access

1. Look for **"Manage Data"** in the navigation bar (top right, with a Settings icon)
2. Click it to open the data entry page
3. Choose between two tabs:
   - **Add Parked Vehicle** - Add a currently parked vehicle
   - **Add History Entry** - Add a completed parking session

## Features

### Add Parked Vehicle Tab

Fill out the form to add a vehicle that's currently parked:

- **Vehicle Type** (required): Motorcycle, Car, Van, or Truck
- **Plate Number** (required): e.g., "ABC 1234"
- **Brand**: e.g., "Toyota"
- **Model**: e.g., "Vios"
- **Color**: e.g., "Silver"
- **Parking Slot** (required): Format like "B1-01", "A1-05"
- **Entry Time** (required): Select date and time
- **Remarks**: Optional notes

**What happens:**
- Vehicle appears in Dashboard immediately
- Slot shows as occupied on Parking Map
- Vehicle appears in Check-Out list
- Data is saved to JSON files automatically

### Add History Entry Tab

Fill out the form to add a completed parking session:

- **Plate Number** (required)
- **Vehicle Type** (required)
- **Parking Slot** (required)
- **Check-out Date & Time** (required)
- **Duration** (required): e.g., "2 hrs 4 mins" or "45 mins"
- **Fee** (required): Amount in PHP (e.g., 80.00)
- **Payment Method** (required): Cash, Gcash, PayMaya, or Credit Card
- **Status** (required): Completed or Cancelled

**What happens:**
- Entry appears in History page immediately
- Included in Reports & Analytics
- Data is saved to JSON files automatically

## Validation

The system automatically validates:
- ✅ Required fields are filled
- ✅ Slot format is correct
- ✅ Slot is not already occupied (for vehicles)
- ✅ Vehicle is not already parked (for vehicles)
- ✅ Fee is a valid number (for history)
- ✅ All data formats are correct

## Success Messages

- ✅ Green success message appears when data is added
- ❌ Red error message appears if something goes wrong
- Forms reset automatically after successful submission

## Data Persistence

- All data is **automatically saved** to JSON files
- Data **persists** across server restarts
- No need to manually edit files anymore!

## Example Workflow

1. **Add a Parked Vehicle:**
   - Go to "Manage Data" → "Add Parked Vehicle" tab
   - Fill in: Plate "NEW 1234", Type "Car", Slot "B1-02", Entry Time (select)
   - Click "Add Vehicle"
   - ✅ Vehicle appears in Dashboard!

2. **Add a History Entry:**
   - Go to "Manage Data" → "Add History Entry" tab
   - Fill in all required fields
   - Click "Add History Entry"
   - ✅ Entry appears in History page!

## Tips

- **Slot Format**: Use format `{Zone}{Level}-{Number}` (e.g., B1-01, A1-05, D2-15)
- **Entry Time**: Use the date/time picker - it's easier!
- **Duration Format**: Use readable format like "2 hrs 4 mins" or "45 mins"
- **Check First**: Make sure the slot isn't already occupied before adding a vehicle

## Navigation

The "Manage Data" page is accessible from:
- Navigation bar (top right) - "Manage Data" button with Settings icon
- Direct URL: `http://localhost:5173/manage-data`

## Benefits

✅ **No file editing** - Everything through the UI
✅ **Real-time validation** - Know immediately if something's wrong
✅ **Automatic saving** - No manual file saves needed
✅ **User-friendly** - Forms with helpful hints
✅ **Persistent** - Data saved automatically to files

---

**Enjoy easy data entry through the UI!** 🎉
