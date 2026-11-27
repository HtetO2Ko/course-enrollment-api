import { Router } from "express";
import { EnrollmentController } from "../controllers/enrollment.controller";
import { EnrollmentService } from "../services/enrollment.service";
import { EnrollmentRepo } from "../repositories/enrollment.repository";
import { restrictTo, verifyToken } from "../middlewares/auth.middleware";

const router = Router();

const enrollmentRepository = new EnrollmentRepo();
const enrollmentService = new EnrollmentService(enrollmentRepository);
const enrollmentController = new EnrollmentController(enrollmentService);

router.use(verifyToken);

router.get(
  "/admin/pending",
  restrictTo("ADMIN"),
  enrollmentController.getUnapprovedEnrollments,
);
router.patch(
  "/:enrollmentid/approve",
  restrictTo("ADMIN"),
  enrollmentController.approveEnrollment,
);

router.post("/create", restrictTo("USER"), enrollmentController.create);
router.get(
  "/my-enrollments",
  restrictTo("USER"),
  enrollmentController.getMyEnrollments,
);
router.delete(
  "/:enrollmentid",
  restrictTo("USER"),
  enrollmentController.removeMine,
);

export default router;
