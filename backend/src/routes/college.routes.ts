import { Router } from "express";
import { CollegeController } from "../controllers/college.controller";
import { Validator } from "../validators";
import { authenticate, verifyDBA } from "../middlewares/auth.middleware";

const router = Router();

// Public: list approved colleges (used in applicant form)
router.get("/", CollegeController.getColleges);
// Public: autocomplete search for applicant form
router.get("/search", CollegeController.searchColleges);

// DBA-protected routes
router.post("/", authenticate, verifyDBA, Validator.createCollege, CollegeController.createCollege);
router.put("/:id", authenticate, verifyDBA, CollegeController.updateCollege);
router.delete("/:id", authenticate, verifyDBA, CollegeController.deleteCollege);

export default router;
