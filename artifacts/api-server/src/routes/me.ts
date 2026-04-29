import { Router, type IRouter, type Request, type Response } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { GetMyProfileResponse, PromoteSelfToAdminResponse } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/adminMiddleware";

const router: IRouter = Router();

async function buildProfile(userId: string) {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId));
  if (!user) throw new Error("User not found");

  const adminRows = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.isAdmin, true))
    .limit(1);

  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    profileImageUrl: user.profileImageUrl,
    isAdmin: user.isAdmin,
    hasAnyAdmin: adminRows.length > 0,
  };
}

router.get("/me", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const profile = await buildProfile(req.user!.id);
  res.json(GetMyProfileResponse.parse(profile));
});

router.post(
  "/me/promote-admin",
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const adminRows = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.isAdmin, true))
      .limit(1);

    if (adminRows.length > 0 && adminRows[0]!.id !== req.user!.id) {
      res.status(403).json({ error: "An admin already exists" });
      return;
    }

    await db
      .update(usersTable)
      .set({ isAdmin: true })
      .where(eq(usersTable.id, req.user!.id));

    const profile = await buildProfile(req.user!.id);
    res.json(PromoteSelfToAdminResponse.parse(profile));
  },
);

export default router;
