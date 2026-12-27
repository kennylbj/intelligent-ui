export default function App() {
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const all = [
    { item: '台账补录', status: '已超期' },
    { item: '制度更新', status: '正常' },
    { item: '权限清理', status: '已超期' },
    { item: '档案归集', status: '正常' },
    { item: '系统巡检', status: '正常' },
  ];
  const rows = onlyOverdue ? all.filter((r) => r.status === '已超期') : all;
  return (
    <Stack>
      <Switch label="只看超期" value={onlyOverdue} onChange={setOnlyOverdue} />
      <Table
        columns={[
          { key: 'item', title: '整改事项' },
          { key: 'status', title: '状态' },
        ]}
        rows={rows}
      />
    </Stack>
  );
}
