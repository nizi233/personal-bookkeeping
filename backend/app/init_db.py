# 必须先导入 models，Base.metadata 才会“认识”这两张表
from app import models  # noqa: F401
from app.database import Base, engine


def init_db() -> None:
    Base.metadata.create_all(bind=engine)
    print("Tables created successfully!")


if __name__ == "__main__":
    init_db()
