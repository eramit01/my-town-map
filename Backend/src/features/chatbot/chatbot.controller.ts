import type { Request, Response } from 'express';
import { recordAuditLog } from '../../shared/services/audit.service.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { chatbotLeadService } from './chatbot-lead.service.js';
import { chatbotRulesService } from './chatbot-rules.service.js';
import { inventoryMatchingService } from './inventory-matching.service.js';
import type { ChatbotAnswers, ChatbotConfig } from './chatbot.types.js';

export const chatbotController = {
  // Public endpoints
  async getPublicConfig(_req: Request, res: Response): Promise<void> {
    const data = await chatbotRulesService.getPublicBundle();
    sendSuccess(res, data);
  },

  async upsertSession(req: Request, res: Response): Promise<void> {
    const result = await chatbotLeadService.upsertSession(req.body);
    sendSuccess(res, result);
  },

  async matchInventory(req: Request, res: Response): Promise<void> {
    const { answers } = req.body as { answers: ChatbotAnswers };
    const result = await inventoryMatchingService.findMatchingProperties(answers);
    sendSuccess(res, result);
  },

  async submitLead(req: Request, res: Response): Promise<void> {
    const result = await chatbotLeadService.submitLead(req.body);
    sendSuccess(res, result, {
      statusCode: 201,
      message: 'Enquiry submitted successfully',
    });
  },

  async postAction(req: Request, res: Response): Promise<void> {
    const leadId = Number(req.params.id);
    const result = await chatbotLeadService.handlePostAction(leadId, req.body);
    sendSuccess(res, result, { message: 'Action recorded' });
  },

  // Admin management endpoints
  async getAdminOverview(_req: Request, res: Response): Promise<void> {
    const [config, questions, rules, analytics] = await Promise.all([
      chatbotRulesService.getConfig(),
      chatbotRulesService.listQuestions(false),
      chatbotRulesService.listRules(false),
      chatbotLeadService.getAdminAnalytics(),
    ]);
    sendSuccess(res, { config, questions, rules, ...analytics });
  },

  async updateConfig(req: Request, res: Response): Promise<void> {
    const saved = await chatbotRulesService.updateConfig(req.body as Partial<ChatbotConfig>);
    await recordAuditLog({
      actor: req.user,
      module: 'chatbot',
      action: 'update_config',
      summary: `Updated chatbot configuration (enabled=${saved.isEnabled})`,
      ipAddress: req.ip,
    });
    sendSuccess(res, saved, { message: 'Chatbot settings updated' });
  },

  async createQuestion(req: Request, res: Response): Promise<void> {
    const created = await chatbotRulesService.createQuestion(req.body);
    await recordAuditLog({
      actor: req.user,
      module: 'chatbot',
      action: 'create_question',
      entityType: 'chatbot_question',
      entityId: created.id,
      summary: `Added chatbot question "${created.questionKey}"`,
      ipAddress: req.ip,
    });
    sendSuccess(res, created, { statusCode: 201, message: 'Question created' });
  },

  async updateQuestion(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const updated = await chatbotRulesService.updateQuestion(id, req.body);
    sendSuccess(res, updated, { message: 'Question updated' });
  },

  async deleteQuestion(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    await chatbotRulesService.deleteQuestion(id);
    sendSuccess(res, { id }, { message: 'Question deleted' });
  },

  async createOption(req: Request, res: Response): Promise<void> {
    const questionId = Number(req.params.id);
    const created = await chatbotRulesService.createOption(questionId, req.body);
    sendSuccess(res, created, { statusCode: 201, message: 'Option added' });
  },

  async deleteOption(req: Request, res: Response): Promise<void> {
    const optionId = Number(req.params.id);
    await chatbotRulesService.deleteOption(optionId);
    sendSuccess(res, { id: optionId }, { message: 'Option deleted' });
  },

  async createRule(req: Request, res: Response): Promise<void> {
    const created = await chatbotRulesService.createRule(req.body);
    sendSuccess(res, created, { statusCode: 201, message: 'Conditional rule created' });
  },

  async deleteRule(req: Request, res: Response): Promise<void> {
    const ruleId = Number(req.params.id);
    await chatbotRulesService.deleteRule(ruleId);
    sendSuccess(res, { id: ruleId }, { message: 'Conditional rule deleted' });
  },

  async getConversationDetail(req: Request, res: Response): Promise<void> {
    const sessionId = Number(req.params.id);
    const answers = await chatbotLeadService.getConversationDetail(sessionId);
    sendSuccess(res, answers);
  },
};
