import { defineKit } from '../kit/defineKit.js';
import { Chart } from './components/chart.js';
import { Note, Stat, Steps, Table, Tag, Text } from './components/display.js';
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
import { sizes } from './sizes.js';
import { spec } from './spec.js';

/** The Ant Design components. Their own words follow `ConfigProvider`. */
export const antdKit = /* @__PURE__ */ defineKit(
  spec,
  {
    Stack,
    Section,
    Stat,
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
  },
  sizes,
);

export {
  Button,
  Chart,
  Checkbox,
  Note,
  NumberInput,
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
