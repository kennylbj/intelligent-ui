export default function App() {
  const data = [
    { name: '部门A', balance: 1200, ret: 0.8, profit: 36 },
    { name: '部门B', balance: 980, ret: 1.2, profit: 28 },
    { name: '部门C', balance: 1530, ret: 0.6, profit: 45 },
  ];
  const rows = data.map(d => ({
    name: d.name,
    balance: d.balance,
    ret: d.ret,
    retAmt: (d.balance * d.ret / 100).toFixed(2),
    profit: d.profit,
    roa: (d.profit / d.balance * 100).toFixed(2),
  }));
  return (
    <Stack>
      <Section title="三部门主要指标对比">
        <Table
          columns={[
            { key: 'name', title: '部门' },
            { key: 'balance', title: '收入（亿元）' },
            { key: 'ret', title: '退货率（%）' },
            { key: 'retAmt', title: '退货金额（亿元）' },
            { key: 'profit', title: '利润（亿元）' },
            { key: 'roa', title: '利润/收入（%）' },
          ]}
          rows={rows}
        />
      </Section>
      <Section title="利润比较（亿元）">
        <Chart type="bar" data={data} x="name" y={['profit']} unit="亿元" />
      </Section>
      <Note
        text="部门C利润 45 亿元最高，且退货率 0.6% 最低；部门B退货率 1.2% 最高、利润 28 亿元最低，退货金额约 11.76 亿元，需重点关注。部门A单位收入创利 3.00% 略高于部门C的 2.94%。"
        tone="info"
      />
    </Stack>
  );
}
