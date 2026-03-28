/**
 * ConfigManager — manages ~/.dominion/config.json.
 * Vendored from repos/private/dominion-cli/src/lib/config.ts
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import type { DominionConfig } from "./types.js";

const DOMINION_DIR = join(homedir(), ".dominion");

const DEFAULT_CONFIG: DominionConfig = {
  preferences: {
    defaultTlds: ["com", "net", "org", "co", "io"],
    outputFormat: "table",
  },
};

export class ConfigManager {
  private readonly configDir: string;
  private readonly configPath: string;

  constructor(configDir?: string) {
    this.configDir = configDir ?? DOMINION_DIR;
    this.configPath = join(this.configDir, "config.json");
  }

  exists(): boolean {
    return existsSync(this.configPath);
  }

  load(): DominionConfig {
    if (!this.exists()) {
      return { ...DEFAULT_CONFIG };
    }

    try {
      const raw = readFileSync(this.configPath, "utf-8");
      const parsed = JSON.parse(raw) as Partial<DominionConfig>;
      return {
        ...DEFAULT_CONFIG,
        ...parsed,
        preferences: {
          ...DEFAULT_CONFIG.preferences,
          ...parsed.preferences,
        },
      };
    } catch {
      return { ...DEFAULT_CONFIG };
    }
  }

  save(config: DominionConfig): void {
    this.ensureDir();
    writeFileSync(this.configPath, JSON.stringify(config, null, 2), "utf-8");
    chmodSync(this.configPath, 0o600);
  }

  get<K extends keyof DominionConfig>(key: K): DominionConfig[K] {
    const config = this.load();
    return config[key];
  }

  set<K extends keyof DominionConfig>(key: K, value: DominionConfig[K]): void {
    const config = this.load();
    config[key] = value;
    this.save(config);
  }

  clear(): void {
    this.save({ ...DEFAULT_CONFIG });
  }

  getConfigPath(): string {
    return this.configPath;
  }

  getConfigDir(): string {
    return this.configDir;
  }

  private ensureDir(): void {
    if (!existsSync(this.configDir)) {
      mkdirSync(this.configDir, { recursive: true });
    }
  }
}
