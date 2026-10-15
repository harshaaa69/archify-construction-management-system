
from uuid import UUID

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.portfolio import (
    PortfolioCreate,
    PortfolioResponse,
    PortfolioUpdate,
)
from app.services.portfolio_service import (
    create_professional_portfolio,
    get_professional_portfolio_item,
    list_professional_portfolio,
    list_project_portfolio,
    remove_professional_portfolio,
    update_professional_portfolio,
)


router = APIRouter(
    prefix="/portfolios",
    tags=["Portfolios"],
)


@router.post(
    "",
    response_model=PortfolioResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_portfolio(
    data: PortfolioCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_professional_portfolio(db, data, current_user)


@router.get(
    "/professional/{user_id}",
    response_model=list[PortfolioResponse],
)
def get_professional_portfolio(
    user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_professional_portfolio(db, user_id)


@router.get(
    "/project/{project_id}",
    response_model=list[PortfolioResponse],
)
def get_project_portfolio(
    project_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_project_portfolio(db, project_id, current_user)


@router.get(
    "/{portfolio_item_id}",
    response_model=PortfolioResponse,
)
def get_portfolio_item(
    portfolio_item_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_professional_portfolio_item(db, portfolio_item_id)


@router.patch(
    "/{portfolio_item_id}",
    response_model=PortfolioResponse,
)
def update_portfolio(
    portfolio_item_id: UUID,
    data: PortfolioUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return update_professional_portfolio(
        db,
        portfolio_item_id,
        data,
        current_user,
    )


@router.delete(
    "/{portfolio_item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_portfolio(
    portfolio_item_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    remove_professional_portfolio(
        db,
        portfolio_item_id,
        current_user,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
