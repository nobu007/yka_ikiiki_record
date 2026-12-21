import type {
  NotificationProviderRepository,
  NotificationProviderFilterOptions,
  NotificationProviderStatistics,
} from "@/domain/repositories/NotificationProviderRepository";
import {
  type NotificationProvider,
  type NotificationChannel,
  type NotificationProviderType,
  NotificationProviderStatus,
} from "@/domain/entities/NotificationProvider";

const providerStorage: Map<string, NotificationProvider> = new Map();
let providerCounter = 0;

export class InMemoryNotificationProviderRepository
  implements NotificationProviderRepository
{
  async save(provider: NotificationProvider): Promise<NotificationProvider> {
    const toSave = {
      ...provider,
      id: provider.id || `provider-${++providerCounter}`,
      createdAt: provider.createdAt || new Date(),
      updatedAt: new Date(),
    };

    providerStorage.set(toSave.id, toSave);
    return toSave;
  }

  async findById(id: string): Promise<NotificationProvider | undefined> {
    return providerStorage.get(id);
  }

  async findAll(
    options?: NotificationProviderFilterOptions,
  ): Promise<NotificationProvider[]> {
    let providers = Array.from(providerStorage.values());

    const type = options?.type;
    if (type !== undefined) {
      providers = providers.filter((p) => p.type === type);
    }

    const status = options?.status;
    if (status !== undefined) {
      providers = providers.filter((p) => p.status === status);
    }

    const channel = options?.channel;
    if (channel !== undefined) {
      providers = providers.filter((p) => p.channels.includes(channel));
    }

    const sortBy = options?.sortBy ?? "createdAt";
    providers.sort((a, b) => {
      const av = toComparable(a[sortBy]);
      const bv = toComparable(b[sortBy]);
      const result = av < bv ? -1 : av > bv ? 1 : 0;
      return options?.sortOrder === "asc" ? result : -result;
    });

    const offset = options?.offset ?? 0;
    if (options?.limit !== undefined) {
      return providers.slice(offset, offset + options.limit);
    }

    return providers.slice(offset);
  }

  async findByType(
    type: NotificationProviderType,
  ): Promise<NotificationProvider[]> {
    const allProviders = await this.findAll();
    return allProviders.filter((p) => p.type === type);
  }

  async findByStatus(
    status: NotificationProviderStatus,
  ): Promise<NotificationProvider[]> {
    const allProviders = await this.findAll();
    return allProviders.filter((p) => p.status === status);
  }

  async findByChannel(
    channel: NotificationChannel,
  ): Promise<NotificationProvider[]> {
    const allProviders = await this.findAll();
    return allProviders.filter((p) => p.channels.includes(channel));
  }

  async findActiveProviders(): Promise<NotificationProvider[]> {
    const allProviders = await this.findAll();
    return allProviders.filter(
      (p) => p.status === NotificationProviderStatus.ACTIVE,
    );
  }

  async findProvidersByChannel(
    channel: NotificationChannel,
  ): Promise<NotificationProvider[]> {
    const allProviders = await this.findAll();
    return allProviders.filter((p) => p.enabledChannels.includes(channel));
  }

  async updateStatus(
    id: string,
    status: NotificationProviderStatus,
  ): Promise<NotificationProvider | undefined> {
    const provider = providerStorage.get(id);
    if (!provider) {
      return undefined;
    }

    const updated: NotificationProvider = {
      ...provider,
      status,
      updatedAt: new Date(),
    };

    providerStorage.set(id, updated);
    return updated;
  }

  async updateLastUsed(
    id: string,
    lastUsedAt: Date,
  ): Promise<NotificationProvider | undefined> {
    const provider = providerStorage.get(id);
    if (!provider) {
      return undefined;
    }

    const updated: NotificationProvider = {
      ...provider,
      lastUsedAt,
      updatedAt: new Date(),
    };

    providerStorage.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    return providerStorage.delete(id);
  }

  async getStatistics(): Promise<NotificationProviderStatistics> {
    const providers = Array.from(providerStorage.values());
    const byType: Record<string, number> = {};
    const byChannel: Record<string, number> = {};

    for (const provider of providers) {
      byType[provider.type] = (byType[provider.type] ?? 0) + 1;
      for (const channel of provider.channels) {
        byChannel[channel] = (byChannel[channel] ?? 0) + 1;
      }
    }

    const mostUsedType =
      Object.entries(byType).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
    const mostUsedChannel =
      Object.entries(byChannel).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";

    return {
      total: providers.length,
      active: providers.filter(
        (p) => p.status === NotificationProviderStatus.ACTIVE,
      ).length,
      inactive: providers.filter(
        (p) => p.status === NotificationProviderStatus.INACTIVE,
      ).length,
      suspended: providers.filter(
        (p) => p.status === NotificationProviderStatus.SUSPENDED,
      ).length,
      byType,
      byChannel,
      mostUsedType,
      mostUsedChannel,
    };
  }

  clear(): void {
    providerStorage.clear();
    providerCounter = 0;
  }
}

function toComparable(value: unknown): string | number {
  if (value instanceof Date) {
    return value.getTime();
  }
  if (typeof value === "number") {
    return value;
  }
  return String(value);
}
