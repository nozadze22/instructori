import {
  modelProfileSchema,
  type ModelProfile,
  type ModelProfileId,
} from "../types/model-profile.js";

export class ModelRegistryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ModelRegistryError";
  }
}

export class ModelRegistry {
  private readonly profiles = new Map<ModelProfileId, ModelProfile>();

  register(profile: ModelProfile): void {
    const parsed = modelProfileSchema.safeParse(profile);
    if (!parsed.success) {
      throw new ModelRegistryError(
        `Invalid model profile "${profile.id}": ${parsed.error.message}`,
      );
    }
    if (this.profiles.has(profile.id)) {
      throw new ModelRegistryError(
        `Model profile "${profile.id}" is already registered`,
      );
    }
    this.profiles.set(parsed.data.id, parsed.data);
  }

  get(id: ModelProfileId): ModelProfile {
    const profile = this.profiles.get(id);
    if (!profile) {
      throw new ModelRegistryError(`Model profile "${id}" is not registered`);
    }
    return profile;
  }

  resolveModelId(profileId: ModelProfileId): string {
    return this.get(profileId).workersAiModelId;
  }

  list(): ModelProfile[] {
    return [...this.profiles.values()].sort((a, b) =>
      a.id.localeCompare(b.id),
    );
  }
}