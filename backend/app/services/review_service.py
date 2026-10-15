
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.review import Review
from app.models.user import User, UserRole
from app.repositories.review_repository import (
    create_review,
    delete_review,
    get_project_reviews,
    get_review_by_id,
    get_review_by_project_reviewer_and_user,
    get_user_reviews,
    update_review,
)
from app.schemas.review import ReviewCreate, ReviewUpdate
from app.services.project_service import get_project


def create_project_review(
    db: Session,
    data: ReviewCreate,
    current_user: User,
) -> Review:
    project = get_project(
        db,
        data.project_id,
        current_user,
    )

    if (
        current_user.role != UserRole.CLIENT
        or project.client_id != current_user.id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the project client can submit professional reviews",
        )

    if data.reviewed_user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot review yourself",
        )

    allowed_professionals = {
        professional_id
        for professional_id in (
            project.architect_id,
            project.civil_engineer_id,
            project.contractor_id,
        )
        if professional_id is not None
    }

    if data.reviewed_user_id not in allowed_professionals:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The professional is not assigned to this project",
        )

    existing_review = get_review_by_project_reviewer_and_user(
        db,
        project.id,
        current_user.id,
        data.reviewed_user_id,
    )

    if existing_review is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already reviewed this professional for this project",
        )

    review = Review(
        project_id=project.id,
        reviewer_id=current_user.id,
        reviewed_user_id=data.reviewed_user_id,
        rating=data.rating,
        review_text=data.review_text,
    )

    return create_review(db, review)


def list_project_reviews(
    db: Session,
    project_id: UUID,
    current_user: User,
) -> list[Review]:
    project = get_project(
        db,
        project_id,
        current_user,
    )

    return get_project_reviews(
        db,
        project.id,
    )


def list_professional_reviews(
    db: Session,
    user_id: UUID,
    current_user: User,
) -> list[Review]:
    reviews = get_user_reviews(
        db,
        user_id,
    )

    visible_reviews = []

    for review in reviews:
        try:
            get_project(
                db,
                review.project_id,
                current_user,
            )
        except HTTPException as exc:
            if exc.status_code in {
                status.HTTP_403_FORBIDDEN,
                status.HTTP_404_NOT_FOUND,
            }:
                continue
            raise

        visible_reviews.append(review)

    return visible_reviews


def get_project_review(
    db: Session,
    review_id: UUID,
    current_user: User,
) -> Review:
    review = get_review_by_id(
        db,
        review_id,
    )

    if review is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Review not found",
        )

    get_project(
        db,
        review.project_id,
        current_user,
    )

    return review


def update_project_review(
    db: Session,
    review_id: UUID,
    data: ReviewUpdate,
    current_user: User,
) -> Review:
    review = get_project_review(
        db,
        review_id,
        current_user,
    )

    if (
        review.reviewer_id != current_user.id
        and current_user.role != UserRole.ADMIN
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot update another user's review",
        )

    update_data = data.model_dump(
        exclude_unset=True,
    )

    if "rating" in update_data:
        review.rating = update_data["rating"]

    if "review_text" in update_data:
        review.review_text = update_data["review_text"]

    return update_review(
        db,
        review,
    )


def remove_project_review(
    db: Session,
    review_id: UUID,
    current_user: User,
) -> None:
    review = get_project_review(
        db,
        review_id,
        current_user,
    )

    if (
        review.reviewer_id != current_user.id
        and current_user.role != UserRole.ADMIN
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot delete another user's review",
        )

    delete_review(
        db,
        review,
    )
