import {
  type ComponentSpec,
  hasChildren,
  type KitSpec,
  writeProps,
} from './spec.js';

export interface GuideTemplate {
  /** The guide's text, with `{{components}}` where the component list goes. */
  text: string;
  /** Said of a component that takes nested content. */
  nested: string;
  /** Ends the description of a component. */
  stop: string;
}

const PLACEHOLDER = '{{components}}';

/** Builds the text that teaches a model which components there are. */
export const buildGuide = (spec: KitSpec, template: GuideTemplate): string => {
  if (!template.text.includes(PLACEHOLDER)) {
    throw new Error(`The guide template has no ${PLACEHOLDER}`);
  }
  const line = ([name, component]: [string, ComponentSpec]) => {
    const parts = writeProps(component);
    if (hasChildren(component)) parts.push(template.nested);
    return `- <${name}> ${component.about}${template.stop}${parts.join('; ')}`;
  };
  const list = Object.entries(spec).map(line).join('\n');
  return template.text.replace(PLACEHOLDER, () => list);
};
