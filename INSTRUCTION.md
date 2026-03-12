# ParkSmart Parking System Instructions

This document provides step-by-step guidance for end users on how to operate the ParkSmart parking system. It covers both customer-facing actions (check-in, check-out, reservations) and administrative tasks when using the web interface.

---

## 1. Accessing the System

1. Open a web browser and navigate to the application's URL, e.g., `http://localhost:5173`.
2. Log in with your provided credentials. Ensure you have the appropriate role (Cashier, Admin, etc.).

> 🔒 If you cannot log in, contact your system administrator.

---

## 2. Dashboard Overview

After logging in, the Dashboard is the default landing page.

- **Metrics**: total parked vehicles, available slots, revenue figures.
- **Zone status**: visual summary of each parking zone and level.
- **Quick actions**: buttons for check-in, check-out, and reservations.

Use this page for a real-time snapshot of parking activity.

---

## 3. Vehicle Check-In

1. Click the **Check-In** menu item or the button on the dashboard.
2. **Step 1 – Vehicle Info**
   - Enter plate number (e.g., `ABC 1234`).
   - Select vehicle type (Car, Motorbike, Van, Truck).
   - Optionally fill brand, model, and color.
   - If the plate matches an existing reservation, the slot will be pre‑populated.
3. Click **Next**.
4. **Step 2 – Select Slot**
   - Available slots appear based on vehicle type.
   - If a reservation exists, the designated slot is shown and locked; you cannot change it.
   - Otherwise, choose any open slot.
5. Click **Next** to go to **Step 3 – Confirm**.
   - Review the details.
   - Add remarks if needed.
   - Click **Confirm** to finalize and print the receipt.

> ✅ Use the **Back** button to make corrections. **Cancel** from the confirmation screen aborts the check-in; during a reservation it resets the workflow.

---

## 4. Vehicle Check-Out

1. Click **Check-Out** on the sidebar.
2. Search for the vehicle by plate number or slot code.
3. Review the parking duration, fee, and payment methods.
4. Enter payment details and click **Complete**.
5. A receipt will display for printing.

> 🧾 The vehicle is removed from the parked list immediately after check-out.

---

## 5. Parking Map & Reservations

1. Open **Parking Map** from the sidebar.
2. Click any available (green) slot to open the reservation modal.
3. Fill in:
   - Start and End times (no restrictions enforced here).
   - Name, Plate Number, Vehicle Type, Brand, Model, Color, Notes.
4. Click **Reserve** to save. The slot status turns to 'Reserved'.

> 📅 The backend does not validate times; enter sensible values.

### Viewing Reserved Slot Details

- Click a reserved slot; a modal shows reservation info (plate, name, times, etc.).

---

## 6. History & Reports

- **History**: filter past sessions by date, plate, or slot. Export CSV if needed.
- **Reports**: view revenue charts and KPIs over time.

---

## 7. Settings (Admin Only)

- **Users**: manage cashier/admin accounts.
- **Audit Trail**: view system activity logs.

---

## 8. Troubleshooting & Tips

- If the system behaves unexpectedly, refresh the page or clear browser cache.
- When entering plate numbers, only letters, numbers, and spaces are allowed.
- Reservation slots cannot be changed once assigned during check-in.
- Use the **Validate Data** utility (backend) after manual edits to JSON files.

---

## 9. Getting Help

Contact the support team or your administrator with details of the issue and screenshots when possible.

---

This instruction sheet is intended for day-to-day users; for developers refer to the `README.md` file for setup and development guidance.