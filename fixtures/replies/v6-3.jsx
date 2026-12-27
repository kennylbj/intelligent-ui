export default function App() {
  const [ans, setAns] = useState("");

  const options = [
    { value: "", label: "请选择答案" },
    { value: "A", label: "A. 非自然人客户账户间，当日累计人民币 180 万元划转" },
    { value: "B", label: "B. 自然人客户境内账户间，当日累计人民币 50 万元划转" },
    { value: "C", label: "C. 自然人客户跨境账户间，当日累计人民币 15 万元划转" },
    { value: "D", label: "D. 当日现金收支累计人民币 3 万元" },
  ];

  const reasons = {
    A: "非自然人客户账户之间的划转，报告起点是人民币 200 万元（含），180 万元未达标准。",
    C: "自然人客户跨境划转，报告起点是人民币 20 万元（含），15 万元未达标准。",
    D: "现金收支的报告起点是人民币 5 万元（含），3 万元未达标准。",
  };

  const correct = ans === "B";

  const standards = [
    { type: "现金收支（缴存、支取、结售汇、兑换、汇款、票据解付等）", line: "人民币 5 万元（含）以上" },
    { type: "非自然人客户账户之间的款项划转", line: "人民币 200 万元（含）以上" },
    { type: "自然人客户境内账户之间的款项划转", line: "人民币 50 万元（含）以上" },
    { type: "自然人客户跨境账户之间的款项划转", line: "人民币 20 万元（含）以上" },
  ];

  return (
    <Stack>
      <Section title="题目">
        <Text content="根据《金融机构大额交易和可疑交易报告管理办法》，下列交易中，金融机构应当作为大额交易报告的是：" />
        <Select label="选择答案" value={ans} options={options} onChange={setAns} />
      </Section>

      {ans === "" && (
        <Note text="请从下拉框中选择一个选项，选后立即给出判断和解析。" tone="info" />
      )}

      {ans !== "" && (
        <Section title="判断与解析">
          {correct ? (
            <Note text="回答正确！" tone="success" />
          ) : (
            <Note text={`回答错误。正确答案是 B。你选的 ${ans} 不构成大额交易报告。${reasons[ans]}`} tone="error" />
          )}
          <Text
            content="B 正确：自然人客户境内账户之间的款项划转，当日单笔或累计人民币 50 万元（含）以上即达到大额交易报告标准，50 万元正好达标。"
          />
          <Text
            muted
            content="提示：达到大额交易标准的应当报送大额交易报告；此外还要结合资金性质、来源去向等判断是否属于可疑交易，两者是并行要求。"
          />
        </Section>
      )}

      <Section title="大额交易报告标准对照">
        <Table
          columns={[
            { key: "type", title: "交易类型" },
            { key: "line", title: "报告起点（当日单笔或累计）" },
          ]}
          rows={standards}
        />
      </Section>
    </Stack>
  );
}
