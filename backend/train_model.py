"""
CNN Model Training Script for Chest X-Ray Pneumonia Detection
MCA 3rd Semester Deep Learning Project:
"AI-Based Human Disease Prediction System Using Deep Learning"

Dataset Expected Folder Structure:
----------------------------------
backend/
  dataset/
    train/
      NORMAL/
      PNEUMONIA/
    val/
      NORMAL/
      PNEUMONIA/
    test/
      NORMAL/
      PNEUMONIA/

Recommended Public Dataset:
"Chest X-Ray Images (Pneumonia)" by Kermany et al. (available on Kaggle).
"""

import json
import os
from datetime import datetime, timezone

import numpy as np
import tensorflow as tf
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score, recall_score
from tensorflow.keras import layers, models
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint
from tensorflow.keras.preprocessing.image import ImageDataGenerator

# Reproducibility seed
tf.random.set_seed(42)
np.random.seed(42)

# Configuration constants
IMAGE_SIZE = (150, 150)
BATCH_SIZE = 32
EPOCHS = 15

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_DIR = os.path.join(BASE_DIR, "dataset")
TRAIN_DIR = os.path.join(DATASET_DIR, "train")
VAL_DIR = os.path.join(DATASET_DIR, "val")
TEST_DIR = os.path.join(DATASET_DIR, "test")

MODELS_DIR = os.path.join(BASE_DIR, "models")
MODEL_SAVE_PATH = os.path.join(MODELS_DIR, "pneumonia_cnn.h5")
METRICS_SAVE_PATH = os.path.join(MODELS_DIR, "evaluation_metrics.json")


def verify_dataset_folders():
    """Checks that train, val, and test folders exist with NORMAL and PNEUMONIA subfolders."""
    required = [
        os.path.join(TRAIN_DIR, "NORMAL"),
        os.path.join(TRAIN_DIR, "PNEUMONIA"),
        os.path.join(VAL_DIR, "NORMAL"),
        os.path.join(VAL_DIR, "PNEUMONIA"),
        os.path.join(TEST_DIR, "NORMAL"),
        os.path.join(TEST_DIR, "PNEUMONIA"),
    ]
    missing = [path for path in required if not os.path.isdir(path)]
    if missing:
        raise FileNotFoundError(
            "Dataset directories are missing:\n"
            + "\n".join(f"  - {p}" for p in missing)
            + "\n\nDownload the Kaggle 'Chest X-Ray Images (Pneumonia)' dataset and place "
            "train/, val/, and test/ folders inside backend/dataset/."
        )


def build_cnn_model(input_shape=(150, 150, 3)):
    """
    Builds a clear, student-friendly Sequential CNN for binary classification:
      - 3 Convolutional + ReLU + MaxPooling blocks for hierarchical feature extraction
      - Flatten + Dropout to reduce overfitting
      - Dense(128, ReLU) hidden layer
      - Dense(1, Sigmoid) output layer (0 = Normal, 1 = Pneumonia)
    """
    model = models.Sequential(
        [
            layers.Input(shape=input_shape),
            # Block 1: Low-level edge and contrast filters
            layers.Conv2D(32, (3, 3), activation="relu", padding="same"),
            layers.MaxPooling2D(pool_size=(2, 2)),
            # Block 2: Rib cage and lung texture patterns
            layers.Conv2D(64, (3, 3), activation="relu", padding="same"),
            layers.MaxPooling2D(pool_size=(2, 2)),
            # Block 3: Alveolar opacity & consolidation features
            layers.Conv2D(128, (3, 3), activation="relu", padding="same"),
            layers.MaxPooling2D(pool_size=(2, 2)),
            # Classification head
            layers.Flatten(),
            layers.Dropout(0.5),
            layers.Dense(128, activation="relu"),
            layers.Dense(1, activation="sigmoid"),
        ]
    )

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-4),
        loss="binary_crossentropy",
        metrics=["accuracy"],
    )
    return model


def train_and_evaluate():
    verify_dataset_folders()
    os.makedirs(MODELS_DIR, exist_ok=True)

    # 1. Data preprocessing & augmentation
    # Rescale pixel values from [0, 255] to [0.0, 1.0]
    train_datagen = ImageDataGenerator(
        rescale=1.0 / 255.0,
        rotation_range=12,
        zoom_range=0.1,
        width_shift_range=0.05,
        height_shift_range=0.05,
        horizontal_flip=True,
    )
    eval_datagen = ImageDataGenerator(rescale=1.0 / 255.0)

    train_generator = train_datagen.flow_from_directory(
        TRAIN_DIR,
        target_size=IMAGE_SIZE,
        batch_size=BATCH_SIZE,
        class_mode="binary",
        classes=["NORMAL", "PNEUMONIA"],
        shuffle=True,
    )

    val_generator = eval_datagen.flow_from_directory(
        VAL_DIR,
        target_size=IMAGE_SIZE,
        batch_size=BATCH_SIZE,
        class_mode="binary",
        classes=["NORMAL", "PNEUMONIA"],
        shuffle=False,
    )

    test_generator = eval_datagen.flow_from_directory(
        TEST_DIR,
        target_size=IMAGE_SIZE,
        batch_size=BATCH_SIZE,
        class_mode="binary",
        classes=["NORMAL", "PNEUMONIA"],
        shuffle=False,
    )

    print("Class mapping:", train_generator.class_indices)  # {'NORMAL': 0, 'PNEUMONIA': 1}

    # 2. Build CNN architecture
    model = build_cnn_model(input_shape=(IMAGE_SIZE[0], IMAGE_SIZE[1], 3))
    model.summary()

    # 3. Callbacks for saving best model & stopping early if validation loss plateaus
    callbacks = [
        ModelCheckpoint(
            MODEL_SAVE_PATH,
            monitor="val_accuracy",
            save_best_only=True,
            verbose=1,
        ),
        EarlyStopping(
            monitor="val_loss",
            patience=4,
            restore_best_weights=True,
            verbose=1,
        ),
    ]

    # 4. Train model
    print("\nStarting CNN training...")
    model.fit(
        train_generator,
        epochs=EPOCHS,
        validation_data=val_generator,
        callbacks=callbacks,
    )

    # Save final best model
    model.save(MODEL_SAVE_PATH)
    print(f"\nTrained CNN model saved to: {MODEL_SAVE_PATH}")

    # 5. Evaluate on unseen test set and record real metrics
    print("\nEvaluating model on test dataset...")
    test_generator.reset()
    y_prob = model.predict(test_generator, verbose=1).ravel()
    y_pred = (y_prob >= 0.5).astype(int)
    y_true = test_generator.classes

    acc = float(accuracy_score(y_true, y_pred))
    prec = float(precision_score(y_true, y_pred, zero_division=0))
    rec = float(recall_score(y_true, y_pred, zero_division=0))
    f1 = float(f1_score(y_true, y_pred, zero_division=0))
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred).ravel()

    metrics_payload = {
        "evaluatedAt": datetime.now(timezone.utc).isoformat(),
        "testSampleCount": int(len(y_true)),
        "accuracy": round(acc, 4),
        "precision": round(prec, 4),
        "recall": round(rec, 4),
        "f1Score": round(f1, 4),
        "confusionMatrix": {
            "trueNormal": int(tn),
            "falsePneumonia": int(fp),
            "falseNormal": int(fn),
            "truePneumonia": int(tp),
        },
    }

    with open(METRICS_SAVE_PATH, "w", encoding="utf-8") as f:
        json.dump(metrics_payload, f, indent=2)

    print(f"Real test metrics saved to: {METRICS_SAVE_PATH}")
    print(json.dumps(metrics_payload, indent=2))


if __name__ == "__main__":
    train_and_evaluate()
