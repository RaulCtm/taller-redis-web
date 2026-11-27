FROM redis:8-alpine

RUN apk add --no-cache python3 py3-pip \
    && python3 -m venv /opt/lab
ENV PATH="/opt/lab/bin:${PATH}" \
    PYTHONUNBUFFERED=1
WORKDIR /lab
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py .
COPY public ./public
USER redis
CMD ["sh", "-c", "exec uvicorn app:app --host 0.0.0.0 --port ${PORT:-10000}"]
