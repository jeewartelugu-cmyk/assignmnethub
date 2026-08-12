import { Router } from "express";
import { TicketController } from "../controllers/ticket.controller";
import { Validator } from "../validators";

const router = Router();

router.get("/", TicketController.getTickets);
router.post("/", Validator.createTicket, TicketController.createTicket);
router.put("/:id", TicketController.updateTicket);

export default router;
