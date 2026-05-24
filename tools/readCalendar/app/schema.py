from pydantic import BaseModel

class ReadCalendarInput(BaseModel):
    email: str
    days_after: int
