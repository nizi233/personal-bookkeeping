# 第三方包：pydantic-settings（负责自动加载并校验 .env）
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # 字段名大小写不敏感，会自动匹配 .env 里的 DATABASE_URL
    database_url: str

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
    )


# 全局单例配置对象
settings = Settings()
