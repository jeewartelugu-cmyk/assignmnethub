import { Router } from "express";
import { UserController } from "../controllers/user.controller";
import { Validator } from "../validators";
import { authenticate, verifyDBA } from "../middlewares/auth.middleware";

const router = Router();

router.use(authenticate);

router.get("/", verifyDBA, UserController.getUsers);
router.post("/", verifyDBA, Validator.createUser, UserController.createUser);
router.put("/:id", UserController.updateUser);

export default router;
