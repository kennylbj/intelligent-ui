export default function App() {
  const [ans, setAns] = useState("");
  const [locked, setLocked] = useState(false);
  const options = [
    { value: "A", label: "A. 当日单笔或累计交易人民币1万元以上（含）、外币等值1000美元以上（含）的现金收支" },
    { value: "B", label: "B. 当日单笔或累计交易人民币5万元以上（含）、外币等值1万美元以上（含）的现金收支" },
    { value: "C", label: "C. 当日单笔或累计交易人民币10万元以上（含）、外币等值1万美元以上（含）的现金收支" },
    { value: "D", label: "D. 当日单笔或累计交易人民币20万元以上（含）、外币等值2万美元以上（含）的现金收支" },
  ];
  const right = "B";
  const rows = [
    { type: "现金收支", std: "人民币5万元／外币等值1万美元" },
    { type: "非自然人客户账户之间款项划转", std: "人民币200万元／外币等值20万美元" },
    { type: "自然人客户账户境内款项划转", std: "人民币50万元／外币等值10万美元" },
    { type: "自然人客户账户跨境款项划转", std: "人民币20万元／外币等值1万美元" },
  ];
  const pick = (v) => {
    if (locked) return;
    setAns(v);
    setLocked(true);
  };
  return (
    <Stack>
      <Section title="题目">
        <Text content="根据《金融机构大额交易和可疑交易报告管理办法》，对自然人客户现金收支的大额交易报告标准是：" />
        <Select label="请选择答案" value={ans} options={[{ value: "", label: "— 请选择 —" }, ...options]} onChange={pick} />
        {!ans && <Note text="选择后自动判定并给出解析。" tone="info" />}
        {ans && ans === right && <Tag text="回答正确 ✓" color="green" />}
        {ans && ans !== right && <Tag text={"回答错误：你选了 " + ans} color="red" />}
      </Section>
      {ans && (
        <Section title="解析">
          <Text content="正确答案是 B。" />
          <Text content="该办法第五条把“大额交易”定义为达到固定金额门槛就必须上报的交易，按交易类型分设不同标准。现金因为切断资金链条最彻底、最难追溯，所以门槛最低：当日单笔或累计人民币5万元以上（含）、外币等值1万美元以上（含）的现金缴存、支取、结售汇、现钞兑换、现金汇款等，都应当报告。选项中1万元、10万元、20万元三个现金门槛均与规定不符。" />
          <Table columns={[{ key: "type", title: "交易类型" }, { key: "std", title: "大额交易报告标准" }]} rows={rows} />
          <Text content="还要注意：大额交易报告是“达到金额就报”的客观标准，与资金是否违法无关；可疑交易报告则是另一条线，只要交易与客户身份、资金来源用途、经营状况不符，无论金额大小都要提交可疑交易报告。" muted />
        </Section>
      )}
    </Stack>
  );
}
