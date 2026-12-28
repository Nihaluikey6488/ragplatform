import { Router } from "express";
import { conversationValidator } from "../validators/conversation.validator.js";
import { validate } from "../middleware/validate.middleware.js";
import { requireAuth } from "../middleware/auth.middleware.js";
const router = Router();

/**
 * @POST
 * @route /conversations
 * @desc Handle User's message
 * @access Private
 * @body { message: String, conversation?:string } User's message to the conversation
 */
router.post("/", requireAuth, conversationValidator, validate);

export default router;
