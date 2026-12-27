import { Router, type IRouter } from "express";
import menusRouter from "./menus";
import pagesRouter from "./pages";
import publicCmsRouter from "./public";

const router: IRouter = Router();

router.use(pagesRouter);
router.use(menusRouter);
router.use(publicCmsRouter);

export default router;
