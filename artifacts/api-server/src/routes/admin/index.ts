import { Router, type IRouter } from "express";
import auditRouter from "./audit";
import dashboardRouter from "./dashboard";
import leadsRouter from "./leads";
import recordsRouter from "./records";
import usersRouter from "./users";

const router: IRouter = Router();

router.use(auditRouter);
router.use(dashboardRouter);
router.use(leadsRouter);
router.use(recordsRouter);
router.use(usersRouter);

export default router;
