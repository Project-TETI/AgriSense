FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    MPLCONFIGDIR=/tmp/mpl \
    TORCH_HOME=/tmp/torch

RUN apt-get update \
    && apt-get install -y --no-install-recommends libglib2.0-0 libgomp1 \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system agrisense \
    && useradd --system --gid agrisense --create-home agrisense

WORKDIR /app

COPY requirements.txt ./ml/requirements.txt
RUN pip install --upgrade pip \
    && pip install --index-url https://download.pytorch.org/whl/cpu torch torchvision \
    && pip install -r ./ml/requirements.txt

COPY api ./ml/api
COPY model ./ml/model
COPY weights ./ml/weights

RUN chown -R agrisense:agrisense /app

USER agrisense

EXPOSE 8000

CMD ["uvicorn", "ml.api.main:app", "--host", "0.0.0.0", "--port", "8000"]
