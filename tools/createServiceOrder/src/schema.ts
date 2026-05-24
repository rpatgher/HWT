import { z } from "zod";

export const createServiceOrderSchema = z.object({
    service_offer_id: z.string(),
    staff_id: z.string().optional().nullable(),
    additional_staff_id: z.string().optional().nullable(),
    people_needed: z.number(),
    problem_description: z.string(),
    start_date: z.coerce.date().optional().nullable(),
    end_date: z.coerce.date().optional().nullable()
});
