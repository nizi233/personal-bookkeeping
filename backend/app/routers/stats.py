from decimal import Decimal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Category, Transaction
from app.routers.transactions import _month_range
from app.schemas import CategoryStatOut, DailyTrendOut, TransactionType

router = APIRouter(prefix="/api/stats", tags=["stats"])


@router.get("/by-category", response_model=list[CategoryStatOut])
def get_stats_by_category(
    month: str = Query(..., description="月份，格式 YYYY-MM"),
    type: TransactionType = Query(default="expense", description="收支类型"),
    db: Session = Depends(get_db),
) -> list[CategoryStatOut]:
    """按分类聚合某月收支金额与笔数（供环形图/占比列表使用）"""
    start, end = _month_range(month)
    total_expr = func.sum(Transaction.amount).label("total")

    stmt = (
        select(
            Category.id.label("category_id"),
            Category.name,
            Category.color,
            total_expr,
            func.count(Transaction.id).label("count"),
        )
        .join(Category, Transaction.category_id == Category.id)
        .where(
            Transaction.occurred_on >= start,
            Transaction.occurred_on < end,
            Transaction.type == type,
        )
        .group_by(Category.id, Category.name, Category.color)
        .order_by(total_expr.desc())
    )

    rows = db.execute(stmt).all()
    return [
        CategoryStatOut(
            category_id=r.category_id,
            name=r.name,
            color=r.color,
            total=r.total,
            count=r.count,
        )
        for r in rows
    ]


@router.get("/daily-trend", response_model=list[DailyTrendOut])
def get_daily_trend(
    month: str = Query(..., description="月份，格式 YYYY-MM"),
    db: Session = Depends(get_db),
) -> list[DailyTrendOut]:
    """按日期聚合某月每天的总收入与总支出（供柱状图/折线图使用）"""
    start, end = _month_range(month)
    stmt = (
        select(
            Transaction.occurred_on.label("date"),
            func.coalesce(
                func.sum(case((Transaction.type == "income", Transaction.amount), else_=0)),
                Decimal("0.00"),
            ).label("income"),
            func.coalesce(
                func.sum(case((Transaction.type == "expense", Transaction.amount), else_=0)),
                Decimal("0.00"),
            ).label("expense"),
        )
        .where(Transaction.occurred_on >= start, Transaction.occurred_on < end)
        .group_by(Transaction.occurred_on)
        .order_by(Transaction.occurred_on.asc())
    )

    rows = db.execute(stmt).all()
    return [DailyTrendOut(date=r.date, income=r.income, expense=r.expense) for r in rows]
