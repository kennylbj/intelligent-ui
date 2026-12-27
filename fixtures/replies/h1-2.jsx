export default function App() {
  const [principal, setPrincipal] = useState(1000000);
  const [rate, setRate] = useState(3.6);
  const [months, setMonths] = useState(12);

  const n = Math.max(1, Math.round(months));
  const r = rate / 100 / 12;
  const factor = Math.pow(1 + r, n);
  const payment = r === 0 ? principal / n : (principal * r * factor) / (factor - 1);

  const amort = [];
  let bal = principal;
  for (let i = 1; i <= n; i++) {
    const interest = bal * r;
    let pay = payment;
    let prin = payment - interest;
    if (i === n) {
      prin = bal;
      pay = bal + interest;
    }
    bal = bal - prin;
    if (Math.abs(bal) < 1e-6) bal = 0;
    amort.push({ i, pay, prin, interest, bal });
  }

  const totalPay = amort.reduce((s, a) => s + a.pay, 0);
  const totalInterest = totalPay - principal;

  const rows = amort.map((a) => ({
    期数: a.i,
    月供: a.pay.toFixed(2),
    本金: a.prin.toFixed(2),
    利息: a.interest.toFixed(2),
    剩余本金: a.bal.toFixed(2),
  }));

  const chartData = amort.map((a) => ({
    期数: `第${a.i}期`,
    剩余本金: Math.round(a.bal),
  }));

  return (
    <Stack>
      <Section title="贷款参数">
        <NumberInput
          label="贷款金额"
          value={principal}
          min={1000}
          max={100000000}
          step={10000}
          unit="元"
          onChange={setPrincipal}
        />
        <NumberInput
          label="年利率"
          value={rate}
          min={0}
          max={24}
          step={0.1}
          unit="%"
          onChange={setRate}
        />
        <Slider
          label="贷款期限"
          value={n}
          min={1}
          max={60}
          step={1}
          unit="个月"
          onChange={setMonths}
        />
      </Section>

      <Section title="汇总">
        <Stack row>
          <Stat label="每月月供" value={payment.toFixed(2)} unit="元" />
          <Stat label="还款总额" value={totalPay.toFixed(2)} unit="元" />
          <Stat label="利息总额" value={totalInterest.toFixed(2)} unit="元" tone="warning" />
        </Stack>
        <Note
          text={`共 ${n} 期，月利率 ${(r * 100).toFixed(4)}%，利息合计占本金 ${((totalInterest / principal) * 100).toFixed(2)}%。`}
          tone="info"
        />
      </Section>

      <Section title="还款计划表">
        <Table
          columns={[
            { key: "期数", title: "期数" },
            { key: "月供", title: "月供（元）" },
            { key: "本金", title: "本金（元）" },
            { key: "利息", title: "利息（元）" },
            { key: "剩余本金", title: "剩余本金（元）" },
          ]}
          rows={rows}
        />
      </Section>

      {n > 1 && (
        <Section title="剩余本金走势">
          <Chart type="line" data={chartData} x="期数" y={["剩余本金"]} unit="元" />
        </Section>
      )}
    </Stack>
  );
}
