export default function App() {
  const sales = 5230;   // 亿元
  const mom = 1.2;        // %
  const paid = 4180;      // 亿元
  const retRate = 0.92;   // %
  const customers = 36.5; // 万户

  const prevSales = sales / (1 + mom / 100);
  const salesAdd = sales - prevSales;
  const ldr = (paid / sales) * 100;
  const retAmount = (paid * retRate) / 100;

  const r2 = (n) => Number(n.toFixed(2));

  const balanceRows = [
    { name: '销售额', value: sales },
    { name: '回款额', value: paid },
  ];

  const detailRows = [
    { item: '销售额', value: '5230 亿元', note: '较上月 +1.2%' },
    { item: '回款额', value: '4180 亿元', note: '—' },
    { item: '退货率', value: '0.92%', note: `退货金额约 ${r2(retAmount)} 亿元` },
    { item: '客户数', value: '36.5 万户', note: '—' },
  ];

  return (
    <Stack>
      <Section title="核心指标">
        <Stack row>
          <Stat label="销售额" value={sales} unit="亿元" />
          <Stat label="回款额" value={paid} unit="亿元" />
          <Stat label="退货率" value={retRate} unit="%" tone="warning" />
          <Stat label="客户数" value={customers} unit="万户" />
        </Stack>
      </Section>

      <Section title="衍生指标">
        <Stack row>
          <Stat label="回款/销售额比" value={r2(ldr)} unit="%" />
          <Stat label="退货金额" value={r2(retAmount)} unit="亿元" />
          <Stat label="上月销售额" value={r2(prevSales)} unit="亿元" />
          <Stat label="销售月增量" value={r2(salesAdd)} unit="亿元" tone="success" />
        </Stack>
      </Section>

      <Section title="销售与回款对比">
        <Chart type="bar" data={balanceRows} x="name" y={['value']} unit="亿元" />
      </Section>

      <Section title="明细对照">
        <Table
          columns={[
            { key: 'item', title: '指标' },
            { key: 'value', title: '数值' },
            { key: 'note', title: '备注' },
          ]}
          rows={detailRows}
        />
      </Section>

      <Note text="看板数值以当前提供的一期数据为准；回款率、退货金额、上月销售额为推算值。" tone="info" />

      <Button
        primary
        label="生成汇报话术"
        onClick={() =>
          ask(
            `请根据这些指标写一段简要汇报：销售额 ${sales} 亿元（比上月增 ${mom}%），回款额 ${paid} 亿元，回款率 ${r2(ldr)}%，退货率 ${retRate}%，退货金额约 ${r2(retAmount)} 亿元，客户数 ${customers} 万户。`
          )
        }
      />
    </Stack>
  );
}
