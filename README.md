# VisionMeasure

An interactive, high-precision computer vision measurement and posture tracking workspace. The system combines a modern, futuristic glassmorphic UI with robust back-end geometric analysis and pose detection.

> [!NOTE]
> **VisionMeasure** was created out of necessity to measure geometric angles because the founder did not have a physical geometric protractor/measurer available.

## 📸 Workspace Showcase

Here is a visual overview of the VisionMeasure workspace showing the high-precision measurements, live tracking, and interactive analysis interface:

<p align="center">
  <img src="frontend/public/screenshots/Screenshot%202026-05-20%20101748.png" alt="VisionMeasure Dashboard Overview" width="48%" />
  <img src="frontend/public/screenshots/Screenshot%202026-05-20%20101805.png" alt="Angle and Ruler Mode Workspace" width="48%" />
</p>
<p align="center">
  <img src="frontend/public/screenshots/Screenshot%202026-05-19%20132632.png" alt="Live Pose Estimation & Landmark Tracking" width="48%" />
  <img src="frontend/public/screenshots/WhatsApp%20Image%202026-05-20%20at%2010.27.40%20AM.jpeg" alt="Precision Geometric Tracing & Analysis" width="48%" />
</p>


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
