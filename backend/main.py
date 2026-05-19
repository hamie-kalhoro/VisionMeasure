from fastapi import FastAPI, UploadFile, File, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import cv2
import numpy as np
import pytesseract
import base64
import mediapipe as mp

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize MediaPipe Pose using the new Tasks API
from mediapipe.tasks import python
from mediapipe.tasks.python import vision

base_options = python.BaseOptions(model_asset_path='pose_landmarker.task')
options = vision.PoseLandmarkerOptions(
    base_options=base_options,
    output_segmentation_masks=False
)
detector = vision.PoseLandmarker.create_from_options(options)

@app.websocket("/ws/video")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_text()
            if not data:
                continue
            
            if "," in data:
                _, encoded = data.split(",", 1)
            else:
                encoded = data
                
            try:
                image_bytes = base64.b64decode(encoded)
                nparr = np.frombuffer(image_bytes, np.uint8)
                img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            except Exception as e:
                continue
                
            if img is None:
                continue
                
            rgb_img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
            mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb_img)
            results = detector.detect(mp_image)
            
            landmarks_list = []
            if results.pose_landmarks and len(results.pose_landmarks) > 0:
                for lm in results.pose_landmarks[0]:
                    landmarks_list.append({
                        "x": lm.x,
                        "y": lm.y,
                        "visibility": lm.visibility if hasattr(lm, "visibility") else 1.0
                    })
            
            await websocket.send_json({
                "landmarks": landmarks_list
            })
    except WebSocketDisconnect:
        pass
    except Exception as e:
        print(f"WebSocket error: {e}")



@app.post("/analyze-image-data")
async def analyze_image_data(file: UploadFile = File(...)):
    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    
    texts = []
    # 1. OCR for reading values (silent failure if missing)
    try:
        data = pytesseract.image_to_data(img, output_type=pytesseract.Output.DICT)
        for i in range(len(data['text'])):
            text = data['text'][i].strip()
            # Only pick up numeric or measurement-related texts
            if text and (any(char.isdigit() for char in text) or 'cm' in text.lower() or 'deg' in text.lower() or 'm' in text.lower()):
                texts.append({
                    "text": text,
                    "x": data['left'][i],
                    "y": data['top'][i],
                    "w": data['width'][i],
                    "h": data['height'][i]
                })
    except Exception as e:
        print(f"OCR Error: {e}")

    # 2. Geometric corner extraction for snapping (Intersections, endpoints, and sharp bends)
    import math
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    
    # Preprocessing: adaptive thresholding to extract black lines on white paper
    blur = cv2.GaussianBlur(gray, (5, 5), 0)
    thresh = cv2.adaptiveThreshold(blur, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 15, 5)
    
    # Filter out tiny connected components (dust, isolated pixels, random noise specs)
    num_labels, labels, stats, centroids = cv2.connectedComponentsWithStats(thresh)
    cleaned = np.zeros_like(thresh)
    for i in range(1, num_labels):
        if stats[i, cv2.CC_STAT_AREA] > 40:  # Kept if component is larger than 40 px
            cleaned[labels == i] = 255
            
    # Connect minor line gaps from scanning/compression using morphological closing
    kernel_close = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
    closed = cv2.morphologyEx(cleaned, cv2.MORPH_CLOSE, kernel_close)
    
    # Thin binary image to a 1-pixel wide skeleton line representation
    thinned = cv2.ximgproc.thinning(closed)
    
    # Extract line endpoints and junctions using 3x3 neighbor analysis on skeleton
    skeleton_bin = (thinned > 0).astype(np.uint8)
    kernel_neighbor = np.array([[1, 1, 1],
                               [1, 0, 1],
                               [1, 1, 1]], dtype=np.uint8)
    neighbor_count = cv2.filter2D(skeleton_bin, -1, kernel_neighbor)
    
    # Endpoints: pixel is in skeleton and has exactly 1 neighbor
    # Junctions: pixel is in skeleton and has 3 or more neighbors (intersections/turns)
    endpoints = np.column_stack(np.where((skeleton_bin == 1) & (neighbor_count == 1)))
    junctions = np.column_stack(np.where((skeleton_bin == 1) & (neighbor_count >= 3)))
    
    corners_candidates = []
    # Add endpoints to candidates
    for y, x in endpoints:
        corners_candidates.append({"x": int(x), "y": int(y)})
    # Add junctions to candidates
    for y, x in junctions:
        corners_candidates.append({"x": int(x), "y": int(y)})
        
    # Also run Shi-Tomasi on the skeleton to detect high-curvature points/sharp bends (L-junctions)
    corners_shi = cv2.goodFeaturesToTrack(thinned, maxCorners=300, qualityLevel=0.01, minDistance=8)
    if corners_shi is not None:
        for corner in corners_shi:
            x, y = map(int, corner.ravel())
            corners_candidates.append({"x": x, "y": y})
            
    # Remove candidate points that overlap with OCR text bounding boxes to avoid text labels snapping
    no_text_corners = []
    for c in corners_candidates:
        overlap = False
        for t in texts:
            pad = 12  # Padding around OCR bounding boxes
            if (t['x'] - pad <= c['x'] <= t['x'] + t['w'] + pad) and (t['y'] - pad <= c['y'] <= t['y'] + t['h'] + pad):
                overlap = True
                break
        if not overlap:
            no_text_corners.append(c)
            
    # Deduplicate corners that are extremely close to each other (closer than 8 pixels)
    filtered_corners = []
    for c in no_text_corners:
        too_close = False
        for fc in filtered_corners:
            if math.hypot(c['x'] - fc['x'], c['y'] - fc['y']) < 8:
                too_close = True
                break
        if not too_close:
            filtered_corners.append(c)

    return JSONResponse(content={
        "width": img.shape[1],
        "height": img.shape[0],
        "texts": texts,
        "corners": filtered_corners
    })
