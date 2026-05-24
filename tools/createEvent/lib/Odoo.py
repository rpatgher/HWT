import asyncio

from datetime import datetime
from zoneinfo import ZoneInfo
from typing import Any
from xmlrpc.client import ServerProxy

class OdooClient:
    def __init__(self, odoo_api_base: str, odoo_database: str, username: str, api_key: str):
        self.common = ServerProxy(f"{odoo_api_base}/xmlrpc/2/common")
        self.models = ServerProxy(f"{odoo_api_base}/xmlrpc/2/object")
        self.odoo_database = odoo_database
        self.username = username
        self.api_key = api_key
        self.uid = None

    async def authenticate(self) -> None:
        """Authenticate with Odoo and return the user ID."""
        self.uid = self.common.authenticate(self.odoo_database, self.username, self.api_key, {})
        if not self.uid:
            raise ValueError("Authentication failed")

    async def get_calendars_by_employee_emails_and_time_frame(self, employee_emails: list[str], date_start: datetime, date_end: datetime) -> list[tuple[str, list[Any]]]:
        """Get the calendar events of employees by their work_emails and a date range."""

        return_values: list[tuple[str, list[Any]]] = []

        #### It's a bit convoluted to get this data out of odoo, so I'll use in-line comments to elaborate on the process in more detail
        # - res.partner is an intermediate model linking hr.employee to calendar.attendee with partner_id.
        # - calendar.event is a calendar event
        # - calendar.attendee is an intermediate model linking calendar.events to res.partner via partner_id
        #
        # So in order to accomplish what this function is supposed to do, we have to do the following:
        #
        #
        # 1) Fetch partner_ids associated with the employee_emails
        #

        partner_id_fetch_results = await asyncio.to_thread(
            self.models.execute_kw,
            self.odoo_database, self.uid, self.api_key,
            'res.partner', 'search_read',
            [[['email', 'in', employee_emails]]],
            {'fields': ['id', 'email']}
        )
        
        if not isinstance(partner_id_fetch_results, list) or len(partner_id_fetch_results) == 0:
            raise ValueError("No partners found with requested emails.")
        
        for partner_id_fetch_result in partner_id_fetch_results:

        #
        # 2) Fetch event_ids from attendees associated with the partner_id
        #

            attendee_event_ids_fetch_results = await asyncio.to_thread(
                self.models.execute_kw,
                self.odoo_database, self.uid, self.api_key,
                'calendar.attendee', 'search_read',
                [[['partner_id', '=', partner_id_fetch_result['id']]]],
                { 'fields': ['event_id'] }
            )

            if not isinstance(attendee_event_ids_fetch_results, list):
                error_message = f"Expected a list when fetching attendees for provided emails from Odoo, got: {attendee_event_ids_fetch_results}"
                raise ValueError(error_message)

            attendee_event_ids = [ attendee['event_id'][0] for attendee in attendee_event_ids_fetch_results if attendee['event_id'][0]]

        #
        # 3) Fetch event_ids of all events in the provided time span
        #
            date_start_string = date_start.astimezone(ZoneInfo('UTC')).strftime('%Y-%m-%d %H:%M:%S')
            date_end_string = date_end.astimezone(ZoneInfo('UTC')).strftime('%Y-%m-%d %H:%M:%S')
            time_sliced_event_id_fetch_results = await asyncio.to_thread(
                self.models.execute_kw,
                self.odoo_database, self.uid, self.api_key,
                'calendar.event', 'search',
                [[
                    ('start', '<=', date_end_string),
                    ('stop', '>=', date_start_string),
                ]],
            )

            if not isinstance(time_sliced_event_id_fetch_results, list):
                error_message = f"Expected a list when fetching event_ids for provided time span from Odoo, got: {time_sliced_event_id_fetch_results}"
                raise ValueError(error_message)

        #
        # 4) Filter out events that do not appear in both event_id sets
        #

            correlated_event_ids = [ event_id for event_id in attendee_event_ids if event_id in time_sliced_event_id_fetch_results ]

        #
        # 5) Fetch event data associated with correlated_event_ids
        #

            events = await asyncio.to_thread(
                self.models.execute_kw,
                self.odoo_database, self.uid, self.api_key,
                'calendar.event', 'read',
                [correlated_event_ids],
                {'fields': ['name', 'start', 'stop', 'allday', 'description']}
            )

            if not isinstance(events, list):
                error_message = f"Expected a list from Odoo, got: {events}"
                raise TypeError(error_message)
            
        #
        # 6) Add events and the corresponding work_email to the results
        #

            return_values.append((partner_id_fetch_result['email'], events))
        
        
        return return_values

    async def create_calendar_event_for_user(self, employee_email: str, name: str, start: datetime, stop: datetime, allday: bool, description: str, location: str) -> bool:
        """Create a new calendar event for a user."""
        #
        # 1) Fetch partner_ids associated with the employee_email
        #

        print("Employee's Email", employee_email)

        partner_id_fetch_results = await asyncio.to_thread(
            self.models.execute_kw,
            self.odoo_database, self.uid, self.api_key,
            'res.partner', 'search_read',
            [[['email', '=', employee_email]]],
            {'fields': ['id']}
        )

        if not isinstance(partner_id_fetch_results, list) or len(partner_id_fetch_results) == 0:
            raise ValueError("No employees found with requested email.")

        partner_id = partner_id_fetch_results[0]['id']

        print("Partner's id: ", partner_id)

        #
        # 2) Create new calendar event
        #
        
        event_id = await asyncio.to_thread(
            self.models.execute_kw,
            self.odoo_database, self.uid, self.api_key,
            'calendar.event', 'create',
            [{
                'name': name,
                'start': start,
                'stop': stop,
                'allday': allday,
                'location': location,
                'description': description,
                # 'user_id': self.uid,
                'partner_ids': [partner_id]
            }]
        )

        #
        # 3) Attach employee as the sole attendee. If that fails, delete the event.
        #

        try:
            _ = await asyncio.to_thread(
                self.models.execute_kw,
                self.odoo_database, self.uid, self.api_key,
                'calendar.attendee', 'create',
                [{
                    'event_id': event_id,
                    'partner_id': partner_id,
                    'state': 'needsAction'
                }]
            )
        except Exception as e:
            print(e)
            try:
                _ = await asyncio.to_thread(
                    self.models.execute_kw,
                    self.odoo_database, self.uid, self.api_key,
                    'calendar.event', 'unlink',
                    [[event_id]]
                )
            except Exception as e2:
                print(e2)
                return False

            return False

        return True
