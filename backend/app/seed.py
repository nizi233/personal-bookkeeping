# 第三方包：sqlalchemy 提供的 PostgreSQL 方言专属 insert（支持 ON CONFLICT DO NOTHING）
from sqlalchemy.dialects.postgresql import insert

from app.database import SessionLocal
from app.models import Category

DEFAULT_CATEGORIES = [
    # 支出分类
    {"name": "餐饮", "type": "expense", "icon": "utensils", "color": "#F97316"},
    {"name": "交通", "type": "expense", "icon": "train", "color": "#3B82F6"},
    {"name": "日用", "type": "expense", "icon": "shopping-bag", "color": "#10B981"},
    {"name": "住房", "type": "expense", "icon": "home", "color": "#8B5CF6"},
    {"name": "娱乐", "type": "expense", "icon": "gamepad-2", "color": "#EC4899"},
    {"name": "医疗", "type": "expense", "icon": "heart-pulse", "color": "#EF4444"},
    {"name": "其他", "type": "expense", "icon": "ellipsis", "color": "#6B7280"},
    # 收入分类
    {"name": "工资", "type": "income", "icon": "wallet", "color": "#059669"},
    {"name": "奖金", "type": "income", "icon": "gift", "color": "#F59E0B"},
    {"name": "理财", "type": "income", "icon": "trending-up", "color": "#0EA5E9"},
    {"name": "其他", "type": "income", "icon": "ellipsis", "color": "#6B7280"},
]


def seed_categories() -> None:
    # 使用 with 上下文自动管理 Session 关闭
    with SessionLocal() as db:
        # 利用我们在 models.py 里建的联合唯一约束 uq_categories_type_name：
        # 如果 (type, name) 已存在就静默跳过，否则正常插入
        stmt = (
            insert(Category)
            .values(DEFAULT_CATEGORIES)
            .on_conflict_do_nothing(constraint="uq_categories_type_name")
            .returning(Category.id)  # 让 PG 只返回实际新插入行的 id
        )
        inserted_ids = db.execute(stmt).scalars().all()
        db.commit()
        print(f"Seed done! Newly inserted rows: {len(inserted_ids)}")



if __name__ == "__main__":
    seed_categories()
