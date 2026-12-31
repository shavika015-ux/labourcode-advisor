import { Router, type IRouter } from "express";
import healthRouter from "./health";
import enquiriesRouter from "./enquiries";
import adminRouter from "./admin";
import cmsRouter from "./cms";
import authRouter from "./auth";
import clientPortalRouter from "./client-portal";
import storageRouter from "./storage";
import signInRouter from "./sign-in";
import ordersRouter from "./orders";
import siteRouter from "./site";
import libraryRouter from "./library";

const router: IRouter = Router();

router.use(healthRouter);
router.use(enquiriesRouter);
router.use(authRouter);
router.use(signInRouter);
router.use(ordersRouter);
router.use(siteRouter);
router.use(adminRouter);
router.use(cmsRouter);
router.use(libraryRouter);
router.use(clientPortalRouter);
router.use(storageRouter);

export default router;
