FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY README.md ./README.md
COPY models ./models

EXPOSE 8010

ENV MODNET_MODEL_PATH=/app/models/modnet_photographic_portrait_matting.onnx

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8010"]
