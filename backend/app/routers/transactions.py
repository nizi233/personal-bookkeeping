# 内置标准库：日期计算与精确十进制
from datetime import date
from decimal import Decimal

# 第三方包：fastapi 与 sqlalchemy
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Category, Transaction
from app.schemas import (
    MonthlySummaryOut,
    TransactionCreate,
    TransactionOut,
    TransactionType,
    TransactionUpdate,
)

router = APIRouter(prefix="/api/transactions", tags=["transactions"])


def _month_range(month: str) -> tuple[date, date]:
    """把 'YYYY-MM' 转成左闭右开区间 [本月1日, 下月1日)，避免大小月/闰年判断"""
    try:
        year_str, month_str = month.split("-")
        year, mon = int(year_str), int(month_str)
        start = date(year, mon, 1)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="month must be in YYYY-MM format (e.g. 2026-12).",
        )
    if mon == 12:
        end = date(year + 1, 1, 1)
    else:
        end = date(year, mon + 1, 1)
    return start, end


def _validate_category_type(db: Session, category_id: int, tx_type: str) -> Category:
    category = db.get(Category, category_id)
    if category is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    if category.type != tx_type:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Category '{category.name}' is type '{category.type}', not '{tx_type}'.",
        )
    return category


@router.get("/summary", response_model=MonthlySummaryOut)
def get_monthly_summary(
    month: str = Query(..., description="月份，格式 YYYY-MM，如 2026-12"),
    db: Session = Depends(get_db),
) -> MonthlySummaryOut:
    """在 PostgreSQL 层直接完成汇总求和，避免把全量流水拉进内存累加"""
    start, end = _month_range(month)
    stmt = select(
        func.coalesce(
            func.sum(case((Transaction.type == "income", Transaction.amount), else_=0)),
            Decimal("0.00"),
        ).label("total_income"),
        func.coalesce(
            func.sum(case((Transaction.type == "expense", Transaction.amount), else_=0)),
            Decimal("0.00"),
        ).label("total_expense"),
    ).where(Transaction.occurred_on >= start, Transaction.occurred_on < end)

    row = db.execute(stmt).one()
    total_income: Decimal = row.total_income
    total_expense: Decimal = row.total_expense
    return MonthlySummaryOut(
        month=month,
        total_income=total_income,
        total_expense=total_expense,
        balance=total_income - total_expense,
    )


@router.get("", response_model=list[TransactionOut])
def list_transactions(
    month: str | None = Query(default=None, description="按月份筛选，格式 YYYY-MM"),
    type: TransactionType | None = Query(default=None),
    category_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[Transaction]:
    stmt = (
        select(Transaction)
        # joinedload 一次性 JOIN 查出分类信息，避免 N+1 查询问题
        .options(joinedload(Transaction.category))
        .order_by(Transaction.occurred_on.desc(), Transaction.id.desc())
    )
    if month is not None:
        start, end = _month_range(month)
        stmt = stmt.where(Transaction.occurred_on >= start, Transaction.occurred_on < end)
    if type is not None:
        stmt = stmt.where(Transaction.type == type)
    if category_id is not None:
        stmt = stmt.where(Transaction.category_id == category_id)
    return list(db.scalars(stmt).all())


@router.post("", response_model=TransactionOut, status_code=status.HTTP_201_CREATED)
def create_transaction(
    payload: TransactionCreate,
    db: Session = Depends(get_db),
) -> Transaction:
    _validate_category_type(db, payload.category_id, payload.type)
    tx = Transaction(**payload.model_dump())
    db.add(tx)
    db.commit()
    db.refresh(tx)
    return db.scalars(
        select(Transaction)
        .options(joinedload(Transaction.category))
        .where(Transaction.id == tx.id)
    ).one()


@router.patch("/{transaction_id}", response_model=TransactionOut)
def update_transaction(
    transaction_id: int,
    payload: TransactionUpdate,
    db: Session = Depends(get_db),
) -> Transaction:
    tx = db.get(Transaction, transaction_id)
    if tx is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found.")

    updates = payload.model_dump(exclude_unset=True)
    new_category_id = updates.get("category_id", tx.category_id)
    new_type = updates.get("type", tx.type)
    _validate_category_type(db, new_category_id, new_type)

    for field, value in updates.items():
        setattr(tx, field, value)
    db.commit()
    return db.scalars(
        select(Transaction)
        .options(joinedload(Transaction.category))
        .where(Transaction.id == tx.id)
    ).one()


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
) -> Response:
    tx = db.get(Transaction, transaction_id)
    if tx is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found.")
    db.delete(tx)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
