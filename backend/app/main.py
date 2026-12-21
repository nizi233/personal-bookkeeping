# 第三方包：fastapi（Web 框架与依赖注入）
from fastapi import Depends, FastAPI
# 第三方包：fastapi.middleware.cors（跨域请求中间件）
from fastapi.middleware.cors import CORSMiddleware
# 第三方包：sqlalchemy（执行原生 SQL 语句与会话类型）
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.routers import categories, stats, transactions

app = FastAPI(title="Personal Bookkeeping API")

# 为阶段 2 的本地 Vite 开发服务器放行跨域请求
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(categories.router)
app.include_router(stats.router)
app.include_router(transactions.router)

@app.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    # 向 PostgreSQL 真实发送一条最轻量的 SQL，验证连接串和驱动是否畅通
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}
