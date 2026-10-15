
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.portfolio import PortfolioItem
from app.models.user import User, UserRole
from app.repositories.portfolio_repository import (
    create_portfolio_item,
    delete_portfolio_item,
    get_portfolio_item_by_id,
    get_project_portfolio_items,
    get_user_portfolio_items,
    update_portfolio_item,
)
from app.repositories.user_repository import get_user_by_id
from app.schemas.portfolio import PortfolioCreate, PortfolioUpdate
from app.services.project_service import get_project


PROFESSIONAL_ROLES = {
    UserRole.ARCHITECT,
    UserRole.CIVIL_ENGINEER,
    UserRole.CONTRACTOR,
}


def validate_portfolio_project(
    db: Session,
    project_id: UUID | None,
    portfolio_owner: User,
    current_user: User,
) -> None:
    if project_id is None:
        return

    project = get_project(
        db,
        project_id,
        current_user,
    )

    assigned_professionals = {
        professional_id
        for professional_id in (
            project.architect_id,
            project.civil_engineer_id,
            project.contractor_id,
        )
        if professional_id is not None
    }

    if portfolio_owner.id not in assigned_professionals:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Portfolio owner is not assigned to this project",
        )


def create_professional_portfolio(
    db: Session,
    data: PortfolioCreate,
    current_user: User,
) -> PortfolioItem:
    if current_user.role not in PROFESSIONAL_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only project professionals can create portfolio items",
        )

    validate_portfolio_project(
        db,
        data.project_id,
        current_user,
        current_user,
    )

    portfolio_item = PortfolioItem(
        user_id=current_user.id,
        project_id=data.project_id,
        title=data.title,
        description=data.description,
        image_url=data.image_url,
        project_url=data.project_url,
    )

    return create_portfolio_item(
        db,
        portfolio_item,
    )


def list_professional_portfolio(
    db: Session,
    user_id: UUID,
) -> list[PortfolioItem]:
    user = get_user_by_id(
        db,
        user_id,
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if user.role not in PROFESSIONAL_ROLES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This user does not have a professional portfolio",
        )

    return get_user_portfolio_items(
        db,
        user_id,
    )


def list_project_portfolio(
    db: Session,
    project_id: UUID,
    current_user: User,
) -> list[PortfolioItem]:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    return get_project_portfolio_items(
        db,
        project.id,
    )


def get_professional_portfolio_item(
    db: Session,
    portfolio_item_id: UUID,
) -> PortfolioItem:
    portfolio_item = get_portfolio_item_by_id(
        db,
        portfolio_item_id,
    )

    if portfolio_item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Portfolio item not found",
        )

    return portfolio_item


def update_professional_portfolio(
    db: Session,
    portfolio_item_id: UUID,
    data: PortfolioUpdate,
    current_user: User,
) -> PortfolioItem:
    portfolio_item = get_professional_portfolio_item(
        db,
        portfolio_item_id,
    )

    if (
        portfolio_item.user_id != current_user.id
        and current_user.role != UserRole.ADMIN
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot update another user's portfolio",
        )

    portfolio_owner = get_user_by_id(
        db,
        portfolio_item.user_id,
    )

    if portfolio_owner is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Portfolio owner not found",
        )

    update_data = data.model_dump(
        exclude_unset=True,
    )

    if "project_id" in update_data:
        validate_portfolio_project(
            db,
            update_data["project_id"],
            portfolio_owner,
            current_user,
        )

    for field, value in update_data.items():
        setattr(
            portfolio_item,
            field,
            value,
        )

    return update_portfolio_item(
        db,
        portfolio_item,
    )


def remove_professional_portfolio(
    db: Session,
    portfolio_item_id: UUID,
    current_user: User,
) -> None:
    portfolio_item = get_professional_portfolio_item(
        db,
        portfolio_item_id,
    )

    if (
        portfolio_item.user_id != current_user.id
        and current_user.role != UserRole.ADMIN
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot delete another user's portfolio",
        )

    delete_portfolio_item(
        db,
        portfolio_item,
    )
