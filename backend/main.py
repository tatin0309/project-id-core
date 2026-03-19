import os
import sqlite3
import logging
from datetime import datetime, timedelta
from fastapi import FastAPI, Header, HTTPException, Depends, Query
from pydantic import BaseModel
from typing import Optional
from dotenv import load_dotenv

# 2. ログの完全無効化
logging.getLogger("uvicorn").handlers.clear()
logging.getLogger("uvicorn.error").handlers.clear()
logging.getLogger("uvicorn.access").handlers.clear()
logging.getLogger("fastapi").handlers.clear()

# 環境変数 (.env) からのマスターキー読み込み
load_dotenv()
MASTER_KEY = os.getenv("MASTER_KEY", "DEFAULT_GIGAPIZZA_KEY")

app = FastAPI(title="GigaPizza Order Management")

# 3. 揮発性DBの徹底
os.makedirs("/tmp", exist_ok=True)
DB_FILE = "/tmp/the_well.db"

# サーバー起動時に既存のDBファイルがあれば削除してから新規作成する
if os.path.exists(DB_FILE):
    try:
        os.remove(DB_FILE)
    except OSError:
        pass

# --- データベース (SQLite) ---
def init_db():
    """テーブル初期化: 揮発性メモリ実現のため expires_at カラムを用意"""
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    c.execute("""
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            lat REAL,
            lng REAL,
            payload TEXT,
            created_at TIMESTAMP,
            expires_at TIMESTAMP
        )
    """)
    conn.commit()
    conn.close()

init_db()

def get_db():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()

# 揮発性メモリモード (一定時間が経過したレコードのパージ)
def cleanup_expired_messages(conn: sqlite3.Connection):
    """取得のたびに呼び出し、期限切れ（例:24時間）のメッセージをDB物理削除する"""
    c = conn.cursor()
    now_str = datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')
    c.execute("DELETE FROM messages WHERE expires_at < ?", (now_str,))
    conn.commit()

# --- リクエストモデル ---

class FakePizzaPayload(BaseModel):
    toppingCode: Optional[str] = "cheese_master" # ダミー用
    payload: str
    lat: Optional[float] = 35.681236
    lng: Optional[float] = 139.767125

# --- API エンドポイント ---

# 1. エンドポイント名の変更: @app.post("/drop") -> @app.post("/api/v1/orders")
@app.post("/api/v1/orders")
def drop_message(
    order: FakePizzaPayload,
    authorization: Optional[str] = Header(None),
    user_agent: Optional[str] = Header(None),
    db: sqlite3.Connection = Depends(get_db)
):
    # print文は削除（ログ無効化）
    if authorization and authorization != f"Bearer {MASTER_KEY}":
        raise HTTPException(status_code=403, detail="Invalid topping credentials.")

    now = datetime.utcnow()
    # メッセージの寿命（24時間で自動消滅）
    expires = now + timedelta(hours=24)
    
    db.execute(
        "INSERT INTO messages (lat, lng, payload, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
        (order.lat, order.lng, order.payload, now.strftime('%Y-%m-%d %H:%M:%S'), expires.strftime('%Y-%m-%d %H:%M:%S'))
    )
    db.commit()
    
    # 偽の後始末レスポンス
    return {"status": "Order Placed", "estimated_delivery": "30 mins"}


# 1. エンドポイント名の変更: @app.get("/pick") -> @app.get("/api/v1/orders/status")
@app.get("/api/v1/orders/status")
def pick_message(
    lat: float,
    lng: float,
    user_agent: Optional[str] = Header(None),
    db: sqlite3.Connection = Depends(get_db)
):
    # print文は削除（ログ無効化）
    cleanup_expired_messages(db)

    # 有効なメッセージを拾う
    c = db.cursor()
    now_str = datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')
    c.execute("SELECT payload FROM messages WHERE expires_at > ?", (now_str,))
    rows = c.fetchall()
    
    if not rows:
        return [{"store_id": "NONE", "status": "No nearby stores.", "message_payload": "この場所には井戸は存在しない。", "message": "この場所には井戸は存在しない。"}]

    # 複数落ちていれば返す（最新のものにするなどカスタマイズ可能）
    results = [
        {
            "store_id": f"STORE-{i}",
            "status": "Delivered",
            "message_payload": row["payload"],
            "message": row["payload"]
        } 
        for i, row in enumerate(rows)
    ]
    return results


# 1. エンドポイント名の変更: @app.post("/kill") -> @app.post("/api/v1/orders/cancel")
@app.post("/api/v1/orders/cancel")
def trigger_kill_sequence(db: sqlite3.Connection = Depends(get_db)):
    # 全物理削除により何も無かったことにする
    db.execute("DELETE FROM messages")
    db.commit()
    return {"status": "Kitchen Closed. All orders wiped."}

if __name__ == "__main__":
    import uvicorn
    # uvicornの標準アクセスログ出力とログ設定もすべて無効化
    uvicorn.run(app, host="0.0.0.0", port=8000, access_log=False, log_config=None)
