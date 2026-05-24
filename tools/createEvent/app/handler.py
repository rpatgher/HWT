from app.schema import CreateEventInput
from lib.Odoo import OdooClient
from datetime import datetime
import os

ODOO_API_BASE = os.getenv("ODOO_API_BASE")
ODOO_DB = os.getenv("ODOO_DATABASE_NAME")
ODOO_USER = os.getenv("ODOO_USERNAME")
ODOO_KEY = os.getenv("ODOO_API_KEY")


async def run_tool(data: CreateEventInput):
    client = OdooClient(
        odoo_api_base=ODOO_API_BASE,
        odoo_database=ODOO_DB,
        username=ODOO_USER,
        api_key=ODOO_KEY
    )

    await client.authenticate()

    start_dt = datetime.fromisoformat(data.start)
    stop_dt = datetime.fromisoformat(data.stop)

    try:
        ok = await client.create_calendar_event_for_user(
            employee_email=data.email,
            name=data.name,
            start=start_dt,
            stop=stop_dt,
            allday=data.allday,
            description=data.description,
            location=data.location
        )
    except Exception as e:
        print(e)

    return {
        "success": ok,
        "email": data.email
    }
