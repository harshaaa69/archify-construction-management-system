
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.portfolio import PortfolioItem


def create_portfolio_item(
    db: Session,
    portfolio_item: PortfolioItem,
) -> PortfolioItem:
    db.add(portfolio_item)
    db.commit()
    db.refresh(portfolio_item)
    return portfolio_item


def get_portfolio_item_by_id(
    db: Session,
    portfolio_item_id: UUID,
) -> PortfolioItem | None:
    return db.get(PortfolioItem, portfolio_item_id)


def get_user_portfolio_items(
    db: Session,
    user_id: UUID,
) -> list[PortfolioItem]:
    statement = (
        select(PortfolioItem)
        .where(PortfolioItem.user_id == user_id)
        .order_by(PortfolioItem.created_at.desc())
    )

    return list(db.scalars(statement).all())


def get_project_portfolio_items(
    db: Session,
    project_id: UUID,
) -> list[PortfolioItem]:
    statement = (
        select(PortfolioItem)
        .where(PortfolioItem.project_id == project_id)
        .order_by(PortfolioItem.created_at.desc())
    )

    return list(db.scalars(statement).all())


def update_portfolio_item(
    db: Session,
    portfolio_item: PortfolioItem,
) -> PortfolioItem:
    db.add(portfolio_item)
    db.commit()
    db.refresh(portfolio_item)
    return portfolio_item


def delete_portfolio_item(
    db: Session,
    portfolio_item: PortfolioItem,
) -> None:
    db.delete(portfolio_item)
    db.commit()
