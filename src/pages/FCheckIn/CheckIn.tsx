import React, { useState } from "react";

type VehicleType = "Motorcycle" | "Car" | "Van" | "Truck";

const slots = [
  "B1-01","B1-02","B1-03","B1-04","B1-05","B1-06","B1-07","B1-08",
  "B1-09","B1-10","B1-11","B1-12","B1-13","B1-14","B1-15","B1-16",
  "B1-17","B1-18","B1-19","B1-20",
  "B2-01","B2-02","B2-03","B2-04","B2-05","B2-06","B2-07","B2-08",
  "B2-09","B2-10","B2-11","B2-12","B2-13","B2-14","B2-16","B2-17",
  "B2-18","B2-19","B2-20","B3-01"
];

const CheckIn = () => {
  const [step, setStep] = useState<number>(1);

  const [vehicleType, setVehicleType] = useState<VehicleType>("Car");
  const [plateNumber, setPlateNumber] = useState("ABC 456");
  const [brand, setBrand] = useState("Toyota");
  const [model, setModel] = useState("Vios");
  const [color, setColor] = useState("Red");

  const [selectedSlot, setSelectedSlot] = useState<string>("B1-02");
  const [remarks, setRemarks] = useState<string>("");

  const next = () => setStep((prev) => prev + 1);
  const back = () => setStep((prev) => prev - 1);

  const completeCheckIn = () => {
    alert("Vehicle Checked In Successfully!");
    setStep(1);
  };

  return (
    <div style={{ padding: "40px", maxWidth: 1000, margin: "auto" }}>
      <h2>Vehicle Check-In</h2>
      <p style={{ color: "#6b7280" }}>Register a new vehicle entry</p>

      {/* Step Indicator */}
      <div style={{ display: "flex", gap: 30, margin: "30px 0" }}>
        <StepIndicator label="Vehicle Info" number={1} step={step} />
        <StepIndicator label="Select Slot" number={2} step={step} />
        <StepIndicator label="Confirm" number={3} step={step} />
      </div>

      {/* STEP 1 */}
      {step === 1 && (
        <div className="card">
          <h3>Vehicle Information</h3>

          <p>Vehicle Type *</p>
          <div style={{ display: "flex", gap: 15 }}>
            {(["Motorcycle", "Car", "Van", "Truck"] as VehicleType[]).map(
              (type) => (
                <button
                  key={type}
                  onClick={() => setVehicleType(type)}
                  style={{
                    padding: "20px 40px",
                    borderRadius: 10,
                    border:
                      vehicleType === type
                        ? "2px solid black"
                        : "1px solid #ccc",
                    background:
                      vehicleType === type ? "#f3f4f6" : "white",
                    cursor: "pointer",
                  }}
                >
                  {type}
                </button>
              )
            )}
          </div>

          <div style={{ marginTop: 20 }}>
            <label>Plate Number *</label>
            <input
              value={plateNumber}
              onChange={(e) => setPlateNumber(e.target.value)}
              className="input"
            />
          </div>

          <div style={{ display: "flex", gap: 20, marginTop: 20 }}>
            <div style={{ flex: 1 }}>
              <label>Brand</label>
              <input
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="input"
              />
            </div>
            <div style={{ flex: 1 }}>
              <label>Model</label>
              <input
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="input"
              />
            </div>
            <div style={{ flex: 1 }}>
              <label>Color</label>
              <input
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="input"
              />
            </div>
          </div>

          <div style={{ textAlign: "right", marginTop: 30 }}>
            <button className="primaryBtn" onClick={next}>
              Next
            </button>
          </div>
        </div>
      )}

      {/* STEP 2 */}
      {step === 2 && (
        <div className="card">
          <h3>Select Parking Slot</h3>
          <p style={{ color: "#6b7280" }}>
            Available slots for car (104 available)
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(8, 1fr)",
              gap: 10,
              marginTop: 20,
            }}
          >
            {slots.map((slot) => (
              <button
                key={slot}
                onClick={() => setSelectedSlot(slot)}
                style={{
                  padding: "10px",
                  borderRadius: 8,
                  border:
                    selectedSlot === slot
                      ? "2px solid black"
                      : "1px solid #ccc",
                  background:
                    selectedSlot === slot ? "black" : "white",
                  color:
                    selectedSlot === slot ? "white" : "black",
                  cursor: "pointer",
                }}
              >
                {slot}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", marginTop: 30 }}>
            <button className="secondaryBtn" onClick={back}>
              Back
            </button>
            <div style={{ marginLeft: "auto" }}>
              <button className="primaryBtn" onClick={next}>
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3 */}
      {step === 3 && (
        <div className="card">
          <h3>Confirm Check-In</h3>

          <div className="summaryBox">
            <div>
              <p><strong>Vehicle Type</strong></p>
              <p>{vehicleType}</p>

              <p><strong>Brand</strong></p>
              <p>{brand}</p>

              <p><strong>Color</strong></p>
              <p>{color}</p>
            </div>

            <div>
              <p><strong>Plate Number</strong></p>
              <p>{plateNumber}</p>

              <p><strong>Model</strong></p>
              <p>{model}</p>

              <p><strong>Parking Slot</strong></p>
              <p>{selectedSlot}</p>
            </div>
          </div>

          <div style={{ marginTop: 20 }}>
            <label>Remarks (Optional)</label>
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="input"
              placeholder="Any special notes or instructions..."
            />
          </div>

          <div style={{ display: "flex", marginTop: 30 }}>
            <button className="secondaryBtn" onClick={back}>
              Back
            </button>
            <div style={{ marginLeft: "auto" }}>
              <button className="primaryBtn" onClick={completeCheckIn}>
                Check In Vehicle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Basic Styling */}
      <style>{`
        .card {
          background: white;
          padding: 30px;
          border-radius: 12px;
          border: 1px solid #e5e7eb;
          margin-top: 20px;
        }

        .input {
          width: 100%;
          padding: 10px;
          border-radius: 8px;
          border: 1px solid #ccc;
          margin-top: 5px;
        }

        .primaryBtn {
          background: black;
          color: white;
          padding: 10px 20px;
          border: none;
          border-radius: 8px;
          cursor: pointer;
        }

        .secondaryBtn {
          background: white;
          color: black;
          padding: 10px 20px;
          border: 1px solid #ccc;
          border-radius: 8px;
          cursor: pointer;
        }

        .summaryBox {
          display: flex;
          justify-content: space-between;
          background: #f3f4f6;
          padding: 20px;
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
};

const StepIndicator = ({
  label,
  number,
  step,
}: {
  label: string;
  number: number;
  step: number;
}) => {
  const isActive = step === number;
  const isCompleted = step > number;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div
        style={{
          width: 30,
          height: 30,
          borderRadius: "50%",
          background: isCompleted
            ? "green"
            : isActive
            ? "black"
            : "#e5e7eb",
          color: "white",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {isCompleted ? "✓" : number}
      </div>
      <span>{label}</span>
    </div>
  );
};

export default CheckIn;