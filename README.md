# VisionMeasure

An interactive, high-precision computer vision measurement and posture tracking workspace. The system combines a modern, futuristic glassmorphic UI with robust back-end geometric analysis and pose detection.

## 🚀 Features

- 📏 **Ruler Mode:** Calculate real-time pixel distances between points.
- 📐 **Angle Mode:** Measure precise geometric angles.
- 🧘 **Posture Detection:** Live posture tracking and landmark estimation over WebSockets using the MediaPipe Pose Task API.
- 📸 **Diagram Analysis:** Upload or capture static images to manually trace and measure exact angles with extreme precision.

## 🛠️ Technology Stack

### Backend
- **FastAPI:** High-performance, async-enabled Python web framework.
- **WebSockets:** Real-time stream of webcam images to the backend.
- **MediaPipe Pose Task API:** State-of-the-art body landmark tracking.
- **OpenCV & PyTesseract:** Pre-processing (skeletonization, junction extraction, Shi-Tomasi corner detection) and OCR engine.

### Frontend
- **React & TypeScript:** Core component architecture.
- **Vite:** Next-generation frontend tooling.
- **Tailwind CSS:** Modern utility-first CSS styling.
- **Framer Motion & Lucide Icons:** Smooth transitions, micro-animations, and futuristic icon pack.

---

## 💻 Setup & Installation

### Backend Setup
1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install the dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the FastAPI server:
   ```bash
   uvicorn main:app --reload
   ```

### Frontend Setup
1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
