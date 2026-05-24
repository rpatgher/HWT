from pydantic import BaseModel

class CreateEventInput(BaseModel):
    email: str
    name: str
    start: str
    stop: str
    allday: bool
    description: str
    location: str