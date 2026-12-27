export default function App() {
  const data = [
    { year: '2023', 计划: 100, 实际: 95 },
    { year: '2024', 计划: 120, 实际: 126 },
    { year: '2025', 计划: 150, 实际: 148 },
    { year: '2026', 计划: 180, 实际: 171 },
  ];
  return (
    <Stack>
      <Chart type="bar" data={data} x="year" y={['计划', '实际']} unit="亿元" />
    </Stack>
  );
}
