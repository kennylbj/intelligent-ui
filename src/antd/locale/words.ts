/** Words that the components themselves put on screen. */
export interface Words {
  yes: string;
  no: string;
  /** Between the name of a slider and its value. */
  colon: string;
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
