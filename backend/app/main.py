# 第三方包：fastapi（Web 框架与依赖注入）
from fastapi import Depends, FastAPI
# 第三方包：sqlalchemy（执行原生 SQL 语句与会话类型）
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db

app = FastAPI(title="Personal Bookkeeping API")


@app.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    # 向 PostgreSQL 真实发送一条最轻量的 SQL，验证连接串和驱动是否畅通
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}
