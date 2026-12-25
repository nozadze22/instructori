import {
  promptKey,
  promptRecordSchema,
  type PromptKey,
  type PromptRecord,
} from "../types/prompt.js";

export class PromptRegistryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PromptRegistryError";
  }
}

export class PromptRegistry {
  private readonly prompts = new Map<PromptKey, PromptRecord>();

  register(record: PromptRecord): void {
    const parsed = promptRecordSchema.safeParse(record);
    if (!parsed.success) {
      throw new PromptRegistryError(
        `Invalid prompt "${record.id}@${record.version}": ${parsed.error.message}`,
      );
    }

    const key = promptKey(parsed.data.id, parsed.data.version);
    if (this.prompts.has(key)) {
      throw new PromptRegistryError(
        `Prompt "${key}" is already registered`,
      );
    }
    this.prompts.set(key, parsed.data);
  }

  get(id: string, version: string): PromptRecord {
    const key = promptKey(id, version);
    const record = this.prompts.get(key);
    if (!record) {
      throw new PromptRegistryError(`Prompt "${key}" is not registered`);
    }
    return record;
  }

  getContent(id: string, version: string): string {
    return this.get(id, version).content;
  }

  list(): PromptRecord[] {
    return [...this.prompts.values()].sort((a, b) => {
      const byId = a.id.localeCompare(b.id);
      return byId !== 0 ? byId : a.version.localeCompare(b.version);
    });
  }

  listVersions(id: string): string[] {
    return this.list()
      .filter((p) => p.id === id)
      .map((p) => p.version);
  }
}