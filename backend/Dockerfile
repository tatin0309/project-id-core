# Dockerベースイメージ（軽量なPythonを使用）
FROM python:3.11-slim

# コンテナ内の作業ディレクトリ
WORKDIR /app

# 依存パッケージ情報のコピーとインストール
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# ソースコードをコンテナ内にコピー
COPY . .

# （必要に応じて）GigaPizza の SQLiteDB の永続化・一時保存マウント
# RenderのFreeプラン等はデプロイ毎にVolumeが消えますが、
# 『揮発性メモリ』という設定ならそれすら都合が良いです。
# VOLUME ["/app/data"]

# 外部へポートを露出
EXPOSE 8000

# APIサーバー(FastAPI)の実行コマンド
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
