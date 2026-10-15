
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.review import Review


def create_review(db: Session, review: Review) -> Review:
    db.add(review)
    db.commit()
    db.refresh(review)
    return review


def get_review_by_id(
    db: Session,
    review_id: UUID,
) -> Review | None:
    return db.get(Review, review_id)


def get_project_reviews(
    db: Session,
    project_id: UUID,
) -> list[Review]:
    statement = (
        select(Review)
        .where(Review.project_id == project_id)
        .order_by(Review.created_at.desc())
    )

    return list(db.scalars(statement).all())


def get_user_reviews(
    db: Session,
    user_id: UUID,
) -> list[Review]:
    statement = (
        select(Review)
        .where(Review.reviewed_user_id == user_id)
        .order_by(Review.created_at.desc())
    )

    return list(db.scalars(statement).all())


def get_review_by_project_reviewer_and_user(
    db: Session,
    project_id: UUID,
    reviewer_id: UUID,
    reviewed_user_id: UUID,
) -> Review | None:
    statement = select(Review).where(
        Review.project_id == project_id,
        Review.reviewer_id == reviewer_id,
        Review.reviewed_user_id == reviewed_user_id,
    )

    return db.scalar(statement)


def update_review(db: Session, review: Review) -> Review:
    db.add(review)
    db.commit()
    db.refresh(review)
    return review


def delete_review(db: Session, review: Review) -> None:
    db.delete(review)
    db.commit()
