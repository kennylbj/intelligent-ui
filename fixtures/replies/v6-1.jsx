export default function App() {
  const [ans, setAns] = useState("");
  const options = [
    { value: "A", label: "A. 人民币 5 万元（含）、外币等值 1 万美元（含）" },
    { value: "B", label: "B. 人民币 20 万元（含）、外币等值 5 万美元（含）" },
    { value: "C", label: "C. 人民币 50 万元（含）、外币等值 10 万美元（含）" },
    { value: "D", label: "D. 人民币 100 万元（含）、外币等值 20 万美元（含）" },
  ];
  const correct = "A";
  const picked = ans !== "";
  const ok = ans === correct;
  return (
    <Stack>
      <Section title="单选题">
        <Text content="根据《金融机构大额交易和可疑交易报告管理办法》，金融机构对当日单笔或累计交易人民币多少元以上（含）、外币等值多少美元以上（含）的现金收支，应当报送大额交易报告？" />
        <Select label="请选择答案" value={ans} options={options} onChange={setAns} />
      </Section>
      {picked && (
        <Section title="判定结果">
          <Tag text={ok ? "回答正确" : "回答错误"} color={ok ? "green" : "red"} />
          <Text content={ok ? "你选对了，答案是 A。" : `你选了 ${ans}，正确答案是 A。`} />
          <Text content="解析：该办法第五条规定，当日单笔或者累计交易人民币 5 万元以上（含 5 万元）、外币等值 1 万美元以上（含 1 万美元）的现金缴存、现金支取、现金结售汇、现钞兑换、现金汇款、现金票据解付及其他形式的现金收支，应当报告大额交易。B 项的 20 万元 / 外币等值 5 万美元是境内非自然人银行账户之间大额款项划转的标准，容易混淆。" />
        </Section>
      )}
    </Stack>
  );
}
