import type {
  AnomalyFilterOptions,
  AnomalyRepository,
  AnomalyStatistics,
} from "@/domain/repositories/AnomalyRepository";
import {
  AnomalySeverity,
  AnomalyType,
  type Anomaly as AnomalyEntity,
} from "@/domain/entities/Anomaly";

const anomalyStorage: Map<string, AnomalyEntity> = new Map();
let anomalyCounter = 0;

export class InMemoryAnomalyRepository implements AnomalyRepository {
  async save(anomaly: AnomalyEntity): Promise<AnomalyEntity> {
    const toSave = {
      ...anomaly,
      id: anomaly.id || `anomaly-${++anomalyCounter}`,
      detectedAt: anomaly.detectedAt || new Date(),
    };

    anomalyStorage.set(toSave.id, toSave);
    return toSave;
  }

  async findById(id: string): Promise<AnomalyEntity | undefined> {
    return anomalyStorage.get(id);
  }

  async findAll(options?: AnomalyFilterOptions): Promise<AnomalyEntity[]> {
    let result = Array.from(anomalyStorage.values());

    if (options) {
      result = result.filter((a) => {
        if (
          options.severity !== undefined &&
          a.severity !== (options.severity as AnomalySeverity)
        ) {
          return false;
        }
        if (
          options.type !== undefined &&
          a.type !== (options.type as AnomalyType)
        ) {
          return false;
        }
        if (
          options.student !== undefined &&
          a.context.student !== options.student
        ) {
          return false;
        }
        if (
          options.acknowledged !== undefined &&
          a.acknowledged !== options.acknowledged
        ) {
          return false;
        }
        if (
          options.startDate !== undefined &&
          a.detectedAt < options.startDate
        ) {
          return false;
        }
        if (options.endDate !== undefined && a.detectedAt > options.endDate) {
          return false;
        }
        return true;
      });
    }

    // Sort by field (default: detectedAt), order (default: desc)
    const sortBy = options?.sortBy ?? "detectedAt";
    const sortOrder = options?.sortOrder ?? "desc";
    result.sort((a, b) => {
      const av = a[sortBy] as string | number | boolean | Date;
      const bv = b[sortBy] as string | number | boolean | Date;
      const an = av instanceof Date ? av.getTime() : av;
      const bn = bv instanceof Date ? bv.getTime() : bv;
      const cmp = an < bn ? -1 : an > bn ? 1 : 0;
      return sortOrder === "asc" ? cmp : -cmp;
    });

    const offset = options?.offset ?? 0;
    const limit = options?.limit;
    return typeof limit === "number"
      ? result.slice(offset, offset + limit)
      : result.slice(offset);
  }

  async findBySeverity(severity: string): Promise<AnomalyEntity[]> {
    const allAnomalies = await this.findAll();
    return allAnomalies.filter(
      (a) => a.severity === (severity as AnomalySeverity),
    );
  }

  async findByType(type: string): Promise<AnomalyEntity[]> {
    const allAnomalies = await this.findAll();
    return allAnomalies.filter((a) => a.type === (type as AnomalyType));
  }

  async findUnacknowledged(): Promise<AnomalyEntity[]> {
    const allAnomalies = await this.findAll();
    return allAnomalies.filter((a) => !a.acknowledged);
  }

  async findByStudent(student: string): Promise<AnomalyEntity[]> {
    const allAnomalies = await this.findAll();
    return allAnomalies.filter((a) => a.context.student === student);
  }

  async findByDateRange(
    startDate: Date,
    endDate: Date,
  ): Promise<AnomalyEntity[]> {
    const allAnomalies = await this.findAll();
    return allAnomalies.filter(
      (a) => a.detectedAt >= startDate && a.detectedAt <= endDate,
    );
  }

  async acknowledge(id: string): Promise<AnomalyEntity | undefined> {
    const anomaly = anomalyStorage.get(id);
    if (!anomaly) {
      return undefined;
    }

    const updated: AnomalyEntity = { ...anomaly, acknowledged: true };
    anomalyStorage.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    return anomalyStorage.delete(id);
  }

  async deleteOldAnomalies(beforeDate: Date): Promise<number> {
    let deleted = 0;
    for (const [id, anomaly] of anomalyStorage) {
      if (anomaly.detectedAt < beforeDate) {
        anomalyStorage.delete(id);
        deleted++;
      }
    }
    return deleted;
  }

  async getStatistics(): Promise<AnomalyStatistics> {
    const allAnomalies = Array.from(anomalyStorage.values());
    const bySeverity: { [key: string]: number } = {};
    const byType: { [key: string]: number } = {};
    let unacknowledged = 0;

    for (const anomaly of allAnomalies) {
      const severityKey = anomaly.severity as string;
      bySeverity[severityKey] = (bySeverity[severityKey] ?? 0) + 1;
      const typeKey = anomaly.type as string;
      byType[typeKey] = (byType[typeKey] ?? 0) + 1;
      if (!anomaly.acknowledged) {
        unacknowledged++;
      }
    }

    let mostCommonType = "";
    let maxTypeCount = 0;
    for (const [type, count] of Object.entries(byType)) {
      if (count > maxTypeCount) {
        maxTypeCount = count;
        mostCommonType = type;
      }
    }

    let mostCommonSeverity = "";
    let maxSeverityCount = 0;
    for (const [severity, count] of Object.entries(bySeverity)) {
      if (count > maxSeverityCount) {
        maxSeverityCount = count;
        mostCommonSeverity = severity;
      }
    }

    return {
      total: allAnomalies.length,
      unacknowledged,
      bySeverity,
      byType,
      mostCommonType,
      mostCommonSeverity,
    };
  }

  async findRecent(days: number): Promise<AnomalyEntity[]> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);

    const allAnomalies = await this.findAll();
    return allAnomalies.filter((a) => a.detectedAt >= cutoff);
  }

  clear(): void {
    anomalyStorage.clear();
    anomalyCounter = 0;
  }
}
