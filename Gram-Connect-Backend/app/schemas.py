import re
from typing import Annotated

from pydantic import BaseModel, Field, field_validator

USER_ID_RE = re.compile(r"^[A-Za-z0-9._-]{3,50}$")


class SignupBody(BaseModel):
    fullName: Annotated[str, Field(min_length=2, max_length=100)]
    userId: Annotated[str, Field(min_length=3, max_length=50)]
    password: Annotated[str, Field(min_length=6, max_length=128)]

    @field_validator("fullName")
    @classmethod
    def _strip_name(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        return v

    @field_validator("userId")
    @classmethod
    def _valid_user_id(cls, v: str) -> str:
        v = v.strip()
        if not USER_ID_RE.match(v):
            raise ValueError("User ID may contain only letters, numbers, dot, dash and underscore (3-50 chars).")
        return v


class LoginBody(BaseModel):
    userId: Annotated[str, Field(min_length=1, max_length=50)]
    password: Annotated[str, Field(min_length=1, max_length=128)]


class FeedbackBody(BaseModel):
    rating: Annotated[int, Field(ge=1, le=5)]
    comment: Annotated[str, Field(max_length=1000)] = ""


class GroupMember(BaseModel):
    name: Annotated[str, Field(min_length=1, max_length=100)]

    @field_validator("name")
    @classmethod
    def _strip(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Enter a name for every group member.")
        return v


class GroupBody(BaseModel):
    name: Annotated[str, Field(min_length=1, max_length=100)]
    leaderName: Annotated[str, Field(min_length=1, max_length=100)]
    leaderPhone: str
    members: Annotated[list[GroupMember], Field(min_length=1, max_length=200)]
    bankAccountNumber: Annotated[str, Field(max_length=50)] = ""
    accountOpenDate: str = ""
    loanTaken: Annotated[float, Field(ge=0)] = 0
    loanPaid: Annotated[float, Field(ge=0)] = 0
    loanPending: Annotated[float, Field(ge=0)] = 0
    loanPurpose: Annotated[str, Field(max_length=1000)] = ""

    @field_validator("leaderPhone")
    @classmethod
    def _phone(cls, v: str) -> str:
        v = v.strip()
        if not re.fullmatch(r"[0-9]{10}", v):
            raise ValueError("Enter a valid 10-digit leader phone number.")
        return v

    @field_validator("accountOpenDate")
    @classmethod
    def _date(cls, v: str) -> str:
        v = v.strip()
        if v and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", v):
            raise ValueError("Account open date must be in YYYY-MM-DD format.")
        return v
