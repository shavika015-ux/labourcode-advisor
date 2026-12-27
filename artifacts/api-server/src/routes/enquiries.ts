import { Router, type IRouter } from "express";
import { CreateEnquiryBody, CreateEnquiryResponse } from "@workspace/api-zod";
import { db, enquiriesTable } from "@workspace/db";

const router: IRouter = Router();

router.post("/enquiries", async (req, res): Promise<void> => {
  const parsed = CreateEnquiryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please check the details and try again." });
    return;
  }
  const [row] = await db
    .insert(enquiriesTable)
    .values(parsed.data)
    .returning({ id: enquiriesTable.id });
  res.status(201).json(CreateEnquiryResponse.parse(row));
});

export default router;
