# 为什么不直接用 models.py？
# models.py（SQLAlchemy）管“数据库表长什么样”；schemas.py（Pydantic）管“HTTP 接口允许前端传什么、返回给前端什么”。分开写可以防止前端误传 id / created_at 等受控字段，也能让 FastAPI 自动做参数校验和生成 TS/Swagger 文档。

# 内置标准库：日期时间、字面量类型约束
from datetime import datetime, date
from decimal import Decimal
from typing import Literal

# 第三方包：pydantic（API 入参校验与出参序列化）
from pydantic import BaseModel, ConfigDict, Field

TransactionType = Literal["expense", "income"]


class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)
    type: TransactionType
    icon: str | None = Field(default=None, max_length=50)
    color: str | None = Field(default=None, max_length=20)


class CategoryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=50)
    icon: str | None = Field(default=None, max_length=50)
    color: str | None = Field(default=None, max_length=20)
    is_archived: bool | None = None


class CategoryOut(BaseModel):
    # 允许直接从 SQLAlchemy ORM 对象读取属性并转成 JSON
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    type: TransactionType
    icon: str | None
    color: str | None
    is_archived: bool
    created_at: datetime


class TransactionCreate(BaseModel):
    category_id: int
    type: TransactionType
    # gt=0 保证金额严格大于 0；max_digits/decimal_places 与数据库 NUMERIC(12,2) 对齐
    amount: Decimal = Field(..., gt=0, max_digits=12, decimal_places=2)
    occurred_on: date
    note: str = Field(default="", max_length=255)


class TransactionUpdate(BaseModel):
    category_id: int | None = None
    type: TransactionType | None = None
    amount: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    occurred_on: date | None = None
    note: str | None = Field(default=None, max_length=255)


class TransactionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    category_id: int
    type: TransactionType
    amount: Decimal
    occurred_on: date
    note: str
    created_at: datetime
    updated_at: datetime
    # 嵌套返回分类信息，前端列表页无需再二次查询分类名和图标
    category: CategoryOut


class MonthlySummaryOut(BaseModel):
    month: str
    total_income: Decimal
    total_expense: Decimal
    balance: Decimal


class CategoryStatOut(BaseModel):
    category_id: int
    name: str
    color: str | None
    total: Decimal
    count: int


class DailyTrendOut(BaseModel):
    date: date
    income: Decimal
    expense: Decimal
