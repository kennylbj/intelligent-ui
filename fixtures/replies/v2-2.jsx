export default function App() {
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const all = [
    { item: '台账补录', status: '已超期' },
    { item: '制度更新', status: '正常' },
    { item: '权限清理', status: '已超期' },
    { item: '档案归集', status: '正常' },
    { item: '系统巡检', status: '正常' },
  ];
  const overdueCount = all.filter(r => r.status === '已超期').length;
  const rows = onlyOverdue ? all.filter(r => r.status === '已超期') : all;

  return (
    <Stack>
      <Section title="整改事项台账">
        <Stack row>
          <Stat label="事项总数" value={all.length} unit="项" />
          <Stat label="已超期" value={overdueCount} unit="项" tone="danger" />
          <Stat label="正常" value={all.length - overdueCount} unit="项" tone="success" />
        </Stack>
        <Switch label="只看超期" value={onlyOverdue} onChange={setOnlyOverdue} />
      </Section>
      <Table
        columns={[{ key: 'item', title: '整改事项' }, { key: 'status', title: '状态' }]}
        rows={rows}
      />
      <Note
        text={`当前显示 ${rows.length} 项，其中超期 ${rows.filter(r => r.status === '已超期').length} 项`}
        tone={rows.some(r => r.status === '已超期') ? 'warning' : 'success'}
      />
    </Stack>
  );
}
