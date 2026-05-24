import { z } from "zod";

export const juniorEmployeesSchema = z.object({
    exclude_id: z.string()
});
