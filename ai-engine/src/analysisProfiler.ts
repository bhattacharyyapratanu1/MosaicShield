// MosaicShield - MosaicVision
// Local processing-stage performance measurement

export type AnalysisStage =
  | "traditional_ocr"
  | "ocr_worker_initialization"
  | "ocr_recognition"
  | "ocr_result_normalization"
  | "ocr_worker_cleanup"
  | "sensitive_text_mapping"
  | "surroundings_mapping"
  | "metadata"
  | "caption"
  | "qr_detection"
  | "barcode_detection"
  | "face_detection"
  | "neural_ocr"
  | "finding_consolidation";

export interface StageTiming {
  stage: AnalysisStage;
  duration_ms: number;
  status: "success" | "error";
}

export interface PerformanceReport {
  total_duration_ms: number;
  stages: StageTiming[];
}

export type PerformanceClock = () => number;

export class AnalysisProfiler {

  private readonly startedAt: number;

  private readonly timings: StageTiming[] = [];

  constructor(
    private readonly clock: PerformanceClock =
      () => performance.now()
  ) {

    this.startedAt = this.clock();

  }

  private record(
    stage: AnalysisStage,
    startedAt: number,
    status: StageTiming["status"]
  ): void {

    this.timings.push({

      stage,

      duration_ms: Math.max(
        0,
        this.clock() - startedAt
      ),

      status

    });

  }

  measure<T>(
    stage: AnalysisStage,
    operation: () => T
  ): T {

    const startedAt = this.clock();

    try {

      const result = operation();

      this.record(
        stage,
        startedAt,
        "success"
      );

      return result;

    } catch (error) {

      this.record(
        stage,
        startedAt,
        "error"
      );

      throw error;

    }

  }

  async measureAsync<T>(
    stage: AnalysisStage,
    operation: () => Promise<T>
  ): Promise<T> {

    const startedAt = this.clock();

    try {

      const result = await operation();

      this.record(
        stage,
        startedAt,
        "success"
      );

      return result;

    } catch (error) {

      this.record(
        stage,
        startedAt,
        "error"
      );

      throw error;

    }

  }

  getReport(): PerformanceReport {

    return {

      total_duration_ms: Math.max(
        0,
        this.clock() - this.startedAt
      ),

      stages: this.timings.map(
        timing => ({ ...timing })
      )

    };

  }

}
