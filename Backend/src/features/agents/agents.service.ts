import { AppError } from '../../shared/errors/AppError.js';
import { propertiesRepository } from '../properties/properties.repository.js';
import { agentsRepository } from './agents.repository.js';
import type { Agent, AgentInput } from './agents.types.js';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export const agentsService = {
  async listPublic(): Promise<Agent[]> {
    return agentsRepository.list(true);
  },

  async listAdmin(): Promise<Agent[]> {
    return agentsRepository.list(false);
  },

  async getBySlug(slug: string) {
    const agent = await agentsRepository.findBySlug(slug);
    if (!agent || !agent.isActive) {
      throw AppError.notFound('Advisor not found');
    }
    const { items: properties } = await propertiesRepository.findMany({
      agentId: agent.id,
      publicOnly: true,
      page: 1,
      limit: 24,
    });
    return { agent, properties };
  },

  async create(input: AgentInput): Promise<Agent> {
    const base = input.slug?.trim() || slugify(input.name);
    const exists = await agentsRepository.findBySlug(base);
    const slug = exists ? `${base}-${Date.now().toString().slice(-4)}` : base;
    return agentsRepository.create({ ...input, slug });
  },

  async update(id: number, input: Partial<AgentInput>): Promise<Agent> {
    const updated = await agentsRepository.update(id, input);
    if (!updated) throw AppError.notFound(`Agent #${id} not found`);
    return updated;
  },

  async toggleActive(id: number, isActive: boolean): Promise<Agent> {
    const updated = await agentsRepository.toggleActive(id, isActive);
    if (!updated) throw AppError.notFound(`Agent #${id} not found`);
    return updated;
  },

  async remove(id: number): Promise<void> {
    const deleted = await agentsRepository.remove(id);
    if (!deleted) throw AppError.notFound(`Agent #${id} not found`);
  },
};
