import { defineKit } from '../kit/defineKit.js';
import { Chart } from './components/chart.js';
import {
  Note,
  Progress,
  Stat,
  Steps,
  Table,
  Tag,
  Text,
} from './components/display.js';
import {
  Button,
  Checkbox,
  NumberInput,
  Select,
  Slider,
  Switch,
  TextInput,
} from './components/inputs.js';
import { Section, Stack, TabItem, Tabs } from './components/layout.js';
import { Drag } from './components/picture.js';
import { sizes } from './sizes.js';
import { spec } from './spec.js';

/** The Ant Design components. Their own words follow `ConfigProvider`. */
export const antdKit = /* @__PURE__ */ defineKit(
  spec,
  {
    Stack,
    Section,
    Stat,
    Progress,
    Note,
    Text,
    Tag,
    Table,
    Chart,
    Tabs,
    TabItem,
    Steps,
    Slider,
    NumberInput,
    Select,
    Switch,
    Checkbox,
    TextInput,
    Button,
    Drag,
  },
  sizes,
);

/** Not a component, but a UI needs it wherever it runs. */
export { useFrame } from '../kit/useFrame.js';
export {
  Button,
  Chart,
  Checkbox,
  Drag,
  Note,
  NumberInput,
  Progress,
  Section,
  Select,
  Slider,
  Stack,
  Stat,
  Steps,
  Switch,
  TabItem,
  Table,
  Tabs,
  Tag,
  Text,
  TextInput,
};
