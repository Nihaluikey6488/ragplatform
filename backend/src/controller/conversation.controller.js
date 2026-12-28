import { config } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getRagQuery } from "../services/ai/agents/ragquery.agent.js";
import { getTitle } from "../services/ai/agents/title.agent.js";
import {
  getConversationByIdAndOrganization,
  createConversation,
} from "../DAO/conversation.dao.js";
import {
  getMessagesByConversationAndOrganization,
  createHumanMessage,
} from "../DAO/messages.dao.js";
import { HumanMessage, AIMessage } from "langchain";
import { getVector } from "../services/ai/embedding.js";
import { rerankResults } from "../services/ai/rerank.js";
import { Document } from "@langchain/core/documents";
import { getRagResultForOrganization } from "../DAO/chunk.dao.js";

/**
 * @function getConversationHistory
 * @param {Object} params
 * @param {String} params.conversationId
 * @param {String} params.organizationId
 * @param {Object} params.user
 * @param {String} params.userMessage
 * @description Get the Conversation history by conversationId (create one conversation if not exists)
 */

export async function getConversationHistory({
  conversationId,
  organizationId,
  user,
  userMessage,
}) {
  // console.log("User:",user)

  const conversation = await getConversationByIdAndOrganization(
    conversationId,
    organizationId,
  );

  // p

  if (conversation) {
    return {
      conversation,
      history: await getMessagesByConversationAndOrganization(
        conversationId,
        organizationId,
      ),
    };
  }

  const title = await getTitle(userMessage);
  //

  // console.log("New Conversation:", user);
  conversation = await createConversation(title, organizationId, user);

  return {
    conversation,
    history: [],
  };
}

export const handleMessageController = asyncHandler(async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const user = req.user;
  // console.log("User:",user)
  const { message, conversation } = req.body;

  const conversationData = await getConversationHistory({
    conversationId: conversation,
    organizationId: user.organization,
    user: user.id,
    userMessage: message,
  });

  // console.log("Conversation Data:",conversationData)

  const userLatestMessage = await createHumanMessage({
    conversationId: conversationData.conversation._id,
    organizationId: user.organization,
    userId: user.id,
    content: message,
  });

  const history = [...conversationData.history, userLatestMessage]
    .map((msg) => {
      if (msg.role === "user") {
        return new HumanMessage(msg.content);
      }

      if (msg.role === "assistant") {
        return new AIMessage(msg.content);
      }
      return null;
    })
    .filter((msg) => msg !== null);

  const ragQuery = await getRagQuery(history);

  const vector = await getVector(message);

  const hybridResult = await getRagResultForOrganization(
    user.organizationId,
    vector,
    ragQuery,
  );

  const rerankedResult = await rerankResults(
    hybridResult.map((doc) => {
      return new Document({
        id: doc.documentId,
        pageContent: doc.content,
        metadata: {
          organization: doc.organization,
          documentId: doc.documentId,
          score: doc.score,
        },
      });
    }),
    ragQuery,
    4,
  );

  console.log(rerankedResult);
});
