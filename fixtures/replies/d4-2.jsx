export default function App() {
  const deposit = 5230;   // 亿元
  const mom = 1.2;        // %
  const loan = 4180;      // 亿元
  const nplRate = 0.92;   // %
  const customers = 36.5; // 万户

  const prevDeposit = deposit / (1 + mom / 100);
  const depositAdd = deposit - prevDeposit;
  const ldr = (loan / deposit) * 100;
  const nplAmount = (loan * nplRate) / 100;

  const r2 = (n) => Number(n.toFixed(2));

  const balanceRows = [
    { name: '存款余额', value: deposit },
    { name: '贷款余额', value: loan },
  ];

  const detailRows = [
    { item: '存款余额', value: '5230 亿元', note: '较上月 +1.2%' },
    { item: '贷款余额', value: '4180 亿元', note: '—' },
    { item: '不良率', value: '0.92%', note: `不良贷款余额约 ${r2(nplAmount)} 亿元` },
    { item: '客户数', value: '36.5 万户', note: '—' },
  ];

  return (
    <Stack>
      <Section title="核心指标">
        <Stack row>
          <Stat label="存款余额" value={deposit} unit="亿元" />
          <Stat label="贷款余额" value={loan} unit="亿元" />
          <Stat label="不良率" value={nplRate} unit="%" tone="warning" />
          <Stat label="客户数" value={customers} unit="万户" />
        </Stack>
      </Section>

      <Section title="衍生指标">
        <Stack row>
          <Stat label="贷款/存款比" value={r2(ldr)} unit="%" />
          <Stat label="不良贷款余额" value={r2(nplAmount)} unit="亿元" />
          <Stat label="上月存款余额" value={r2(prevDeposit)} unit="亿元" />
          <Stat label="存款月增量" value={r2(depositAdd)} unit="亿元" tone="success" />
        </Stack>
      </Section>

      <Section title="存贷余额对比">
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

      <Note text="看板数值以当前提供的一期数据为准；存贷比、不良贷款余额、上月存款余额为推算值。" tone="info" />

      <Button
        primary
        label="生成汇报话术"
        onClick={() =>
          ask(
            `请根据这些指标写一段简要汇报：存款余额 ${deposit} 亿元（比上月增 ${mom}%），贷款余额 ${loan} 亿元，存贷比 ${r2(ldr)}%，不良率 ${nplRate}%，不良贷款余额约 ${r2(nplAmount)} 亿元，客户数 ${customers} 万户。`
          )
        }
      />
    </Stack>
  );
}
