import { z } from "zod";

export const qualidiefEmployeesSchema = z.object({
    minimum_skill_level: z.number().int()
});
