/** Words that the components themselves put on screen. */
export interface Words {
  yes: string;
  no: string;
  /** Between a number and its unit. */
  gap: (unit: string) => string;
  /** The small slices of a pie, added up. */
  others: string;
  /** Below a component that draws only the beginning of its data. */
  cut: (shown: number, all: number) => string;
  noChart: string;
  /** The locale of ECharts. */
  charts: string;
}

/** Words of a program that say how to draw its data. */
export interface Hints {
  /** Names of columns whose numbers are no amounts, such as a phone number. */
  codes: RegExp;
  /** Names that follow on each other, such as months. */
  ordered: RegExp;
}
