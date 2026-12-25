import { DEFAULT_HERO_DATA, heroRepository } from './hero.repository.js';
import type { HeroConfig, UpdateHeroConfigInput } from './hero.types.js';

export const heroService = {
  async getConfig(): Promise<HeroConfig> {
    const existing = await heroRepository.findConfig();
    if (existing) {
      return existing;
    }
    return heroRepository.upsertConfig(DEFAULT_HERO_DATA);
  },

  async updateConfig(input: UpdateHeroConfigInput): Promise<HeroConfig> {
    return heroRepository.upsertConfig(input);
  },

  async resetToDefault(): Promise<HeroConfig> {
    return heroRepository.upsertConfig(DEFAULT_HERO_DATA);
  },
};
