import { z } from "zod";

export const determineProblemDetailsSchema = z.object({
    user_language: z.string(),
    problemDescription: z.string(),
    availableServices: z.array(
        z.object({
            service_name: z.string().min(1),
            service_description: z.string(),
            category: z.string()
        })
    ).min(1, "At least one available service is required")
});
