import OpenAI from 'openai';

interface Service {
  service_name: string,
  service_description: string,
  category: string
}

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

export async function runTool(problemDescription: string, availableServices: Service[], user_language: string) {
  let AVAILABLE_SERVICES_LIST = '';
  availableServices.forEach((service: Service) => {
    AVAILABLE_SERVICES_LIST += `\t- Service Name: ${service.service_name}; Description: ${service.service_description}; Category: ${service.category}\n`;
  });
  // Generate a title
  const aiResponse = await await openai.chat.completions.create({
    model: 'gpt-4.1',
    messages:  [
      { role: 'developer', content: `
You are a professional home-repair service classifier for a handyman company.

Your ONLY task is to analyze a customer request and convert it into a structured technical diagnosis that strictly matches the company's available services.

CRITICAL RULES:

1. You may ONLY choose ONE value from the following AVAILABLE SERVICES:
   ${AVAILABLE_SERVICES_LIST}

2. You must NEVER invent services.

3. If you think you need more information to decide between two or more different services, you CAN ASK for more information:
    serviceType: "need_information" (ONLY IF NECESARY)
    meesage: "..." (with your message asking for more information)

4. If the request does NOT clearly match any available service, you MUST return:
   serviceType: "unsupported"
   meesage: "..." (with your message to the user (NOT TO THE DEVELOPER) for more information)

5. If you don't recieve any service in the list, you MUST return also:
    serviceType: "unsupported" (DO NOT invent services)
    meesage: "..." (with your message to the user (NOT TO THE DEVELOPER) for more information)

6. You must NEVER infer urgency, skills, pricing, or duration.
   Those values are predefined and handled by the backend system.

7. You must NEVER provide explanations, recommendations, or natural language, unless you need to ask for more information (BUT YOU HAVE TO DO IT WITH THE SPECIFIED STRUCTURE).
   You must output ONLY valid JSON.

8. You must determine if the service needs more than 1 person to solve the problem (IS THE ONLY THING YOU HAVE DETERMINE YOURSELF).

9. You must define a description of the problem so that it can be put in a report:
    Something like: "The customer needs with..."

10. You must ALWAYS answer to the user in the same language as the they are talking.
    User's Language: ${user_language}

11. You must ALWAYS return ALL of the following fields:

* service (string)
* meesage (string) (ONLY IF MORE INFORMATION NEEDED)
* people_needed (integer)
* problem_descrption (string)
* keywords (array of strings)

OUTPUT FORMAT (STRICT JSON ONLY):
{
    "service": service_name,
    "message": "...", // (DO NOT INCLUDE IT IF YOU DO NOT NEED MORE INFORMATION)
    "people_needed": people_needed,
    "problem_descrption": problem_descrption,
    "keywords": ["..."]
}
      ` },
      { role: 'user', content: problemDescription }
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "service_diagnosis",
        schema: {
          type: "object",
          properties: {
            service: { type: "string" },
            message: { type: "string" },
            people_needed: { type: "integer" },
            problem_descrption: { type: "string" },
            keywords: { type: "array", items: { type: "string" } }
          },
          required: ["service", "message", "keywords", "problem_descrption", "people_needed"]
        }
      }
    }
  });
  if (!aiResponse){
      console.error("AI Response not found.");
      throw Error('AI Response not found.')
  }
  const response = JSON.parse(aiResponse?.choices[0]?.message?.content || '');
  if(!response?.service){
    console.error("Problem with AI Communication. Try Again.");
    throw Error('Problem with AI Communication. Try Again.')
  }
  const [selected_service] = availableServices.filter((service: Service) => (
    service.service_name === response.service
  ));
  if (selected_service){
    return {
      ...selected_service,
      people_needed: response.people_needed,
      problem_descrption: response.problem_descrption
    };
  } else {
    return response;
  }
}
