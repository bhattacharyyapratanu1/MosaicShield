import type {
  PrivacyFinding
} from "./types";

export interface SensitiveMatch {

  finding: PrivacyFinding;

  start: number;

  end: number;

}
