import cv2
import numpy as np
from ultralytics import YOLO
import easyocr
from flask import Flask, request, jsonify
from flask_cors import CORS
import base64
import os
import requests

app = Flask(__name__)
# Allows React (port 5176) to talk to Python (port 5007)
CORS(app, resources={r"/*": {"origins": "*"}})

# --- INITIALIZATION ---
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "model", "anpr_best.pt")

model = YOLO(MODEL_PATH)
reader = easyocr.Reader(['en'], gpu=False)
ALLOWED_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

def sync_to_node(plate_text):
    """Sends the detected plate to the Node.js backend to log the entry."""
    try:
        # Your Node server is running on port 5006 according to logs
        node_url = "http://127.0.0.1:5006/api/ai/entry" 
        payload = {"plateNumber": plate_text, "vehicleType": "Car"}
        
        # We use a quick timeout so it doesn't freeze the camera if Node is offline
        response = requests.post(node_url, json=payload, timeout=3)
        print(f">>> Node.js Sync Success: {response.json()}")
    except Exception as e:
        print(f">>> Node.js Sync Failed: {e}")

def order_points(pts):
    rect = np.zeros((4, 2), dtype="float32")
    s = pts.sum(axis=1)
    rect[0] = pts[np.argmin(s)]
    rect[2] = pts[np.argmax(s)]
    diff = np.diff(pts, axis=1)
    rect[1] = pts[np.argmin(diff)]
    rect[3] = pts[np.argmax(diff)]
    return rect

def deskew_plate(image):
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    blur = cv2.GaussianBlur(gray, (5,5), 0)
    edged = cv2.Canny(blur, 50, 200)
    
    contours, _ = cv2.findContours(edged, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return image

    try:
        c = max(contours, key=cv2.contourArea)
        peri = cv2.arcLength(c, True)
        approx = cv2.approxPolyDP(c, 0.02 * peri, True)

        if len(approx) == 4:
            pts = approx.reshape(4, 2)
            rect = order_points(pts)
            (tl, tr, br, bl) = rect
            
            widthA = np.sqrt(((br[0] - bl[0]) ** 2) + ((br[1] - bl[1]) ** 2))
            widthB = np.sqrt(((tr[0] - tl[0]) ** 2) + ((tr[1] - tl[1]) ** 2))
            maxWidth = max(int(widthA), int(widthB))
            
            heightA = np.sqrt(((tr[0] - br[0]) ** 2) + ((tr[1] - br[1]) ** 2))
            heightB = np.sqrt(((tl[0] - bl[0]) ** 2) + ((tl[1] - bl[1]) ** 2))
            maxHeight = max(int(heightA), int(heightB))
            
            dst = np.array([
                [0, 0],
                [maxWidth - 1, 0],
                [maxWidth - 1, maxHeight - 1],
                [0, maxHeight - 1]], dtype="float32")
            
            M = cv2.getPerspectiveTransform(rect, dst)
            return cv2.warpPerspective(image, M, (maxWidth, maxHeight))
    except:
        pass
    return image

@app.route('/scan_image', methods=['POST'])
def scan_image():
    try:
        data = request.json
        if 'image' not in data:
            return jsonify({"success": False, "error": "No image provided"}), 400

        image_data = data['image'].split(',')[1] 
        nparr = np.frombuffer(base64.b64decode(image_data), np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        results = model(frame, imgsz=1280, conf=0.35) 
        
        for res in results:
            for box in res.boxes:
                x1, y1, x2, y2 = map(int, box.xyxy[0])
                
                h_img, w_img, _ = frame.shape
                plate_crop = frame[max(0, y1):min(h_img, y2), max(0, x1):min(w_img, x2)]
                
                if plate_crop.size > 0:
                    straightened = deskew_plate(plate_crop)
                    processed = cv2.resize(straightened, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
                    gray = cv2.cvtColor(processed, cv2.COLOR_BGR2GRAY)
                    cleaned = cv2.bilateralFilter(gray, 11, 17, 17)

                    text_results = reader.readtext(cleaned, allowlist=ALLOWED_CHARS)
                    
                    if text_results:
                        text_results.sort(key=lambda x: (x[0][2][0] - x[0][0][0]) * (x[0][2][1] - x[0][0][1]), reverse=True)
                        
                        for (bbox, text, prob) in text_results:
                            cleaned_text = text.upper().replace(" ", "")
                            
                            if len(cleaned_text) < 4:
                                continue
                            
                            has_alpha = any(c.isalpha() for c in cleaned_text)
                            has_digit = any(c.isdigit() for c in cleaned_text)
                            
                            if (has_alpha and has_digit) or len(cleaned_text) >= 5:
                                print(f">>> Plate Identified: {cleaned_text}")
                                # Push to Node.js database immediately!
                                sync_to_node(cleaned_text)
                                return jsonify({"success": True, "plate": cleaned_text})

        # FIX: Ensure we always return JSON to prevent 404 errors if no plate is found
        return jsonify({"success": False, "message": "No valid plate pattern found"}), 200

    except Exception as e:
        print(f"Error: {e}")
        return jsonify({"success": False, "error": str(e)}), 500

if __name__ == '__main__':
    PORT = 5007
    print(f"Starting Local AI Server on http://127.0.0.1:{PORT} ...")
    # HTTP version with Debug active for local development
    app.run(host='0.0.0.0', port=PORT, debug=True)