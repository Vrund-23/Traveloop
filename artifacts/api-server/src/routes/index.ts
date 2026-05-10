import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import tripsRouter from "./trips";
import stopsRouter from "./stops";
import itineraryRouter from "./itinerary";
import destinationsRouter from "./destinations";
import activitiesRouter from "./activities";
import expensesRouter from "./expenses";
import checklistRouter from "./checklist";
import notesRouter from "./notes";
import sharingRouter from "./sharing";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(tripsRouter);
router.use(stopsRouter);
router.use(itineraryRouter);
router.use(destinationsRouter);
router.use(activitiesRouter);
router.use(expensesRouter);
router.use(checklistRouter);
router.use(notesRouter);
router.use(sharingRouter);
router.use(adminRouter);

export default router;
