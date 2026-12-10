import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import {
  listConversations,
  getConversationsSummary,
  getConversation,
  listMessages,
  postMessage,
  readConversation,
} from "../controllers/conversation.controller";

const router = Router();

router.get("/summary", authenticate, getConversationsSummary);
router.get("/", authenticate, listConversations);
router.get("/:id/messages", authenticate, listMessages);
router.post("/:id/messages", authenticate, postMessage);
router.patch("/:id/read", authenticate, readConversation);
router.get("/:id", authenticate, getConversation);

export default router;