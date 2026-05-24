from app.schema import ReadCalendarInput
from lib.Odoo import OdooClient
from datetime import datetime, timezone, timedelta
import os

ODOO_API_BASE = os.getenv("ODOO_API_BASE")
ODOO_DB = os.getenv("ODOO_DATABASE_NAME")
ODOO_USER = os.getenv("ODOO_USERNAME")
ODOO_KEY = os.getenv("ODOO_API_KEY")


async def run_tool(data: ReadCalendarInput):
    client = OdooClient(
        odoo_api_base=ODOO_API_BASE,
        odoo_database=ODOO_DB,
        username=ODOO_USER,
        api_key=ODOO_KEY
    )

    await client.authenticate()

    date_start = datetime.now(timezone.utc)
    date_end = date_start.date() + timedelta(days=data.days_after)

    date_end = datetime.combine(date_end, datetime.max.time(), tzinfo=timezone.utc)

    print(date_start)
    print(date_end)

    results = await client.get_calendars_by_employee_emails_and_time_frame(
        employee_emails=[data.email],
        date_start=date_start,
        date_end=date_end
    )

    if len(results) == 0:
        return {"calendar": [], "email": data.email}

    _, events = results[0]

    return {
        "email": data.email,
        "calendar": events
    }
