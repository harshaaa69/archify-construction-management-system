
from uuid import UUID

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.review import ReviewCreate, ReviewResponse, ReviewUpdate
from app.services.review_service import (
    create_project_review,
    get_project_review,
    list_professional_reviews,
    list_project_reviews,
    remove_project_review,
    update_project_review,
)


router = APIRouter(
    prefix="/reviews",
    tags=["Reviews"],
)


@router.post(
    "",
    response_model=ReviewResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_review(
    data: ReviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_project_review(db, data, current_user)


@router.get(
    "/project/{project_id}",
    response_model=list[ReviewResponse],
)
def get_reviews_for_project(
    project_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_project_reviews(db, project_id, current_user)


@router.get(
    "/professional/{user_id}",
    response_model=list[ReviewResponse],
)
def get_reviews_for_professional(
    user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_professional_reviews(db, user_id, current_user)


@router.get(
    "/{review_id}",
    response_model=ReviewResponse,
)
def get_review(
    review_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_project_review(db, review_id, current_user)


@router.patch(
    "/{review_id}",
    response_model=ReviewResponse,
)
def update_review(
    review_id: UUID,
    data: ReviewUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return update_project_review(db, review_id, data, current_user)


@router.delete(
    "/{review_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_review(
    review_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    remove_project_review(db, review_id, current_user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
