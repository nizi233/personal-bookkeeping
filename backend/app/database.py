# 内置标准库：类型注解
from collections.abc import Generator

# 第三方包：sqlalchemy（ORM 引擎、会话工厂、声明式基类）
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import settings

# 1. 创建数据库引擎（管理底层 psycopg 连接池）
engine = create_engine(
    settings.database_url,
    echo=True,          # 开发期开启：在终端打印实际发往 PostgreSQL 的 SQL，极利于学习排错
    pool_pre_ping=True, # 每次借出连接前探活，避免 PG 重启后出现死连接报错
)

# 2. 创建会话工厂（每次 HTTP 请求从这里生成独立的 Session）
SessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
)


# 3. 所有 ORM 表模型的统一基类（SQLAlchemy 2.0 推荐写法）
class Base(DeclarativeBase):
    pass


# 4. FastAPI 依赖注入函数：保证每个请求用完后自动关闭数据库连接
def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
