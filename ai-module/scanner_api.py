import cv2
import numpy as np
from ultralytics import YOLO
import easyocr
from flask import Flask, request, jsonify
from flask_cors import CORS
import base64

app = Flask(__name__)
CORS(app)

# --- INITIALIZATION ---
MODEL_PATH = './model/anpr_best.pt' 
model = YOLO(MODEL_PATH)
reader = easyocr.Reader(['en'], gpu=False)

@app.route('/scan_image', methods=['POST'])
def scan_image():
    """Receives a base64 image from React and reads the plate."""
    try:
        data = request.json
        if 'image' not in data:
            return jsonify({"success": False, "error": "No image provided"}), 400

        # 1. Decode the base64 image from React into an OpenCV frame
        image_data = data['image'].split(',')[1] 
        nparr = np.frombuffer(base64.b64decode(image_data), np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        # 2. Run YOLO Detection
        results = model(frame, conf=0.5)
        
        for res in results:
            for box in res.boxes:
                x1, y1, x2, y2 = map(int, box.xyxy[0])
                plate_crop = frame[y1:y2, x1:x2]
                
                if plate_crop.size > 0:
                    # 3. Process image for OCR
                    gray = cv2.cvtColor(plate_crop, cv2.COLOR_BGR2GRAY)
                    thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]
                    text_results = reader.readtext(thresh)
                    
                    if text_results:
                        top_result = max(text_results, key=lambda x: x[2])
                        plate_text = top_result[1].upper().replace(" ", "")
                        
                        if len(plate_text) >= 5:
                            print(f">>> AI Found Plate: {plate_text}")
                            return jsonify({"success": True, "plate": plate_text})

        # If it searched the whole image and found nothing
        return jsonify({"success": False, "error": "No plate found in this frame"}), 404

    except Exception as e:
        print(f"Error processing image: {e}")
        return jsonify({"success": False, "error": "Server error"}), 500

if __name__ == '__main__':
    print("--- AI Scanner API Ready (Snapshot Mode) ---")
    print("Listening on http://localhost:5001")
    app.run(port=5001)