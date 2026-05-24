export const TOOL_REGISTRY = {
  determineProblemDetails: {
    url: "http://determine-problem-details-tool:3004/run",
    description: "This tool takes a problem description and determine both the urgency and the skills required to solve the problem.",
    args: {
      problemDescription: "The description of the problem"
    }
  },
  juniorEmployees: {
    url: "http://junior-employees-tool:3011/run",
    description: "This tool accepts a list of required skills for a call. It returns a list of up to three employees who match the requested skills.",
  },
  qualifiedEmployees: {
    url: "http://qualified-employees-tool:3001/run",
    description: "This tool accepts a list of required skills for a call. It returns a list of up to three employees who match the requested skills.",
  },
  readCalendar: {
    url: "http://read-calendar-tool:3002/run",
    description: "This tool takes the email address of an employee and then fetches the associated calendar from Odoo.",
    args: {
      email: "The email of an employee"
    }
  },
  createEvent: {
    url: "http://create-event-tool:3003/run",
    description: "This tool takes the email address of an employee, together with appointment details, to create new events in their Odoo calendar.",
  },
  getServices: {
    url: "http://get-services-tool:3005/run",
    description: "This tool retrieves all the services catalog.",
  },
  generatePDF: {
    url: "http://generate-pdf-tool:3006/run",
    description: "This tool generates a PDF with the appointment details.",
  },
  getServiceOrder: {
    url: "http://get-service-order-tool:3010/run",
    description: "This tool get the service order of the appointment.",
  },
  createServiceOrder: {
    url: "http://create-service-order-tool:3007/run",
    description: "This tool create the service order of the tentative appointment.",
  },
  updateServiceOrder: {
    url: "http://update-service-order-tool:3008/run",
    description: "This tool update the service order of the appointment.",
  },
  validateAddress: {
    url: "http://validate-address-tool:3009/run",
    description: "This tool validates the addres and computes the distance.",
  },
  sendEmail: {
    url: "http://send-email-tool:3012/run",
    description: "This tool sends an email to the customer with the appointment details.",
  },
};