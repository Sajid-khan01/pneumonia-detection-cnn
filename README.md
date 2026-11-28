# AI-Based Human Disease Prediction System Using Deep Learning
**MCA 3rd Semester Deep Learning Academic Project**

An educational full-stack web application demonstrating **Convolutional Neural Network (CNN)** image classification for **Pneumonia Detection from Chest X-Ray Images**.

> **Important Educational Disclaimer:** This system is built strictly for academic learning and demonstration. Its predictions are **not** a substitute for professional medical diagnosis or clinical consultation.

---

## 1. Project Folder Structure

```text
ai-disease-prediction-cnn/
├── backend/
│   ├── app.py                  # Python Flask REST API (/api/health, /api/model-info, /api/predict)
│   ├── train_model.py          # TensorFlow/Keras CNN training & real test-set evaluation script
│   ├── requirements.txt        # Python dependencies (Flask, TensorFlow, Pillow, NumPy, scikit-learn)
│   ├── dataset/                # (You download and place Kaggle Chest X-Ray dataset here)
│   │   ├── train/
│   │   │   ├── NORMAL/
│   │   │   └── PNEUMONIA/
│   │   ├── val/
│   │   │   ├── NORMAL/
│   │   │   └── PNEUMONIA/
│   │   └── test/
│   │       ├── NORMAL/
│   │       └── PNEUMONIA/
│   └── models/                 # Generated automatically after running train_model.py
│       ├── pneumonia_cnn.h5
│       └── evaluation_metrics.json
├── src/
│   ├── assets/images/          # Radiology hero & sample chest X-ray images
│   ├── components/             # React UI pages (Home, Predict, How It Works, About, Model Info)
│   ├── types/                  # TypeScript interfaces
│   └── utils/                  # File validation, 150x150 canvas preprocessing & unit tests
├── server.ts                   # Node/Express preview server for the live web interface
├── index.html
├── package.json
└── README.md
```

---

## 2. How the System Works (Plain English)

1. **User Uploads an X-Ray Image:** The student or user selects a chest X-ray image (`.jpg`, `.jpeg`, or `.png`) on the Prediction page.
2. **Preprocessing:** The image is validated, converted to RGB, resized to `150 × 150` pixels, and its pixel brightness values (`0–255`) are scaled to `[0.0, 1.0]`.
3. **CNN Feature Extraction:** Three `Conv2D + ReLU + MaxPooling2D` blocks automatically scan for edges, rib structures, and hazy white opacity patterns in the lungs.
4. **Classification:** A `Dense(1, activation="sigmoid")` layer outputs a score between `0.0` and `1.0`. Values `>= 0.5` map to **Pneumonia Detected**; values `< 0.5` map to **Normal**.
5. **Result Presentation:** The website displays the uploaded radiograph, predicted class, model output score, short explanation, and medical disclaimer.

---

## 3. Obtaining & Organizing the Dataset

1. Download the public **Chest X-Ray Images (Pneumonia)** dataset by Kermany et al. from Kaggle (`paultimothymooney/chest-xray-pneumonia`).
2. Extract the archive and place `train/`, `val/`, and `test/` inside `backend/dataset/`.
3. Verify each split contains `NORMAL/` and `PNEUMONIA/` image folders.

---

## 4. Training the CNN Model Locally

```bash
# 1. Navigate to the backend folder
cd backend

# 2. Create and activate a Python virtual environment
python -m venv venv
source venv/bin/activate        # On Windows: venv\Scripts\activate

# 3. Install Python dependencies
pip install -r requirements.txt

# 4. Train the CNN and compute real test-set metrics
python train_model.py
```

When training finishes, `train_model.py` saves:
- `backend/models/pneumonia_cnn.h5` (trained CNN weights)
- `backend/models/evaluation_metrics.json` (actual test-set Accuracy, Precision, Recall, F1-Score, and Confusion Matrix)

---

## 5. Running the Full Stack Locally (Flask + React)

**Terminal 1 — Start the Python Flask CNN Server (port 5000):**
```bash
cd backend
source venv/bin/activate
python app.py
```

**Terminal 2 — Start the Frontend Web Application (port 3000):**
```bash
npm install
npm run dev
```

Open `http://localhost:3000`, go to **Model Info → Backend Connection**, set the Flask endpoint to `http://localhost:5000`, and click **Connect Flask Backend**. Predictions on the **Predict** page will then run directly through your trained `pneumonia_cnn.h5` Keras model!

> **Note on Demonstration Preview Mode:** When no trained `.h5` weights are loaded, the web interface clearly labels predictions as **Demonstration Preview Mode**, using deterministic `150 × 150` lung-zone luminance & asymmetry analysis rather than random guesses.
