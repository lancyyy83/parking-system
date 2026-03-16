import cv2
import numpy as np
from ultralytics import YOLO
import easyocr
import argparse
import os
import time
import requests

# --- CONFIGURATION ---
MODEL_PATH = './model/anpr_best.pt' 
BACKEND_URL = "http://localhost:5000/api/checkin/ai-entry"

# --- SCANNING SETTINGS ---
REQUIRED_VOTES = 5      
AUTO_RESUME_DELAY = 7   
COOLDOWN_SECONDS = 30   

# --- STATE CONTROL ---
scanning_active = True
plate_accumulator = {}   
last_detected_plate = None
last_detection_time = 0
resume_timestamp = 0     

# --- INITIALIZATION ---
model = YOLO(MODEL_PATH)
reader = easyocr.Reader(['en'], gpu=False) 

def send_to_backend(plate_number):
    """Sends the actual plate to your Node.js server."""
    print(f"\n[NETWORK] Sending {plate_number} to backend...")
    try:
        payload = {"plateNumber": plate_number}
        # Sends a POST request to your Express route
        response = requests.post(BACKEND_URL, json=payload, timeout=2)
        
        if response.status_code == 201 or response.status_code == 200:
            print(f"[SUCCESS] Vehicle {plate_number} logged in database!")
            return True
        else:
            print(f"[ERROR] Backend rejected the plate. Status: {response.status_code}")
            return False
    except Exception as e:
        print(f"[FAILED] Could not connect to Node.js server: {e}")
        return False
    """Mocks the backend for local testing."""
    print(f"\n[SIMULATION] Sending {plate_number} to internal logs...")
    print(f"[SIMULATION] Status: 201 Created (Vehicle Logged)")
    return True

def process_frame(frame):
    global last_detected_plate, last_detection_time, scanning_active, plate_accumulator
    
    if not scanning_active:
        return frame, False

    # 1. AI Detection
    results = model(frame, conf=0.55)
    
    for res in results:
        for box in res.boxes:
            x1, y1, x2, y2 = map(int, box.xyxy[0])
            plate_crop = frame[y1:y2, x1:x2]
            
            if plate_crop.size > 0:
                # 2. Preprocessing
                gray = cv2.cvtColor(plate_crop, cv2.COLOR_BGR2GRAY)
                thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]

                # 3. OCR Reading
                text_results = reader.readtext(thresh)
                
                if text_results:
                    top_result = max(text_results, key=lambda x: x[2])
                    plate_text = top_result[1].upper().replace(" ", "")
                    
                    if len(plate_text) >= 5:
                        # Add a "Vote"
                        plate_accumulator[plate_text] = plate_accumulator.get(plate_text, 0) + 1
                        progress = plate_accumulator[plate_text]
                        
                        # HUD: Show progress bar on the car
                        cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 165, 255), 2)
                        cv2.putText(frame, f"VERIFYING: {progress}/{REQUIRED_VOTES}", (x1, y1 - 10),
                                    cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 165, 255), 2)
                        
                        # 4. Trigger on 5 votes 
                        if progress >= REQUIRED_VOTES:
                            current_time = time.time()
                            
                            # Log and Stop Scanning
                            if send_to_backend(plate_text): 
                                last_detected_plate = plate_text
                                last_detection_time = current_time
                                scanning_active = False 
                                plate_accumulator = {}   
                                return frame, True
                                    
    return frame, False

def main():
    global scanning_active, resume_timestamp
    cap = cv2.VideoCapture(0)
    
    if not cap.isOpened():
        print("Error: Could not open webcam.")
        return

    print("--- STI Parking AI: Local Simulation Mode ---")
    
    while True:
        ret, frame = cap.read()
        if not ret: break
        
        current_time = time.time()

        # Handle Auto-Resume Timer
        if not scanning_active and resume_timestamp != 0:
            if current_time >= resume_timestamp:
                scanning_active = True
                resume_timestamp = 0
                print("\nScanner Ready. Waiting for next vehicle...")

        # Process frame
        processed, found = process_frame(frame)
        
        if found:
            resume_timestamp = time.time() + AUTO_RESUME_DELAY

        # --- DISPLAY OVERLAY ---
        if not scanning_active:
            # Show a nice green overlay when "Locked"
            overlay = processed.copy()
            cv2.rectangle(overlay, (10, 10), (450, 100), (0, 100, 0), -1)
            cv2.addWeighted(overlay, 0.4, processed, 0.6, 0, processed)
            
            cv2.putText(processed, f"DETECTED: {last_detected_plate}", (20, 50), 
                        cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0), 2)
            
            countdown = max(0, int(resume_timestamp - current_time))
            cv2.putText(processed, f"Gate Closing... Resuming in {countdown}s", (20, 85), 
                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, (200, 200, 200), 1)
        else:
            cv2.putText(processed, "SCANNER ACTIVE", (20, 40), 
                        cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)

        cv2.imshow('Parking System Offline Demo', processed)
        
        key = cv2.waitKey(1) & 0xFF
        if key == ord('r'):
            scanning_active = True
            resume_timestamp = 0
            plate_accumulator = {}
            print("\nManual Reset.")
        if key == ord('q'):
            break

    cap.release()
    cv2.destroyAllWindows()

if __name__ == "__main__":
    main()