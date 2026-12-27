export default function App() {
  const [choice, setChoice] = useState('');
  const options = [
    { value: 'A', label: 'A. 客户当日单笔存入现金人民币3万元' },
    { value: 'B', label: 'B. 客户为外国政要本人或其家庭成员、密切关系人' },
    { value: 'C', label: 'C. 本地新设企业开立基本存款账户，证照资料齐全' },
    { value: 'D', label: 'D. 客户通过手机银行办理境内转账人民币5万元' },
  ];
  const correct = choice === 'B';

  return (
    <Stack>
      <Section title="单选题（反洗钱）">
        <Text content="根据现行反洗钱监管规定，下列哪种情形属于金融机构应当开展强化客户尽职调查（EDD）的情形？" />
        <Select label="选择答案" value={choice} options={options} onChange={setChoice} />
        {choice !== '' && (
          <Note
            tone={correct ? 'success' : 'error'}
            text={correct ? '回答正确！' : '回答错误，正确答案是 B。'}
          />
        )}
      </Section>

      {choice !== '' && (
        <Section title="解析">
          <Text content="B（正确）：外国政要及其家庭成员、密切关系人属于监管明确提示的高风险客户。金融机构应当对其采取强化尽职调查：核实身份、了解资金来源和用途、取得高级管理层批准，并开展持续强化交易监测。" />
          <Text content="A：现金收支单笔或当日累计达到人民币5万元（含）以上才触发大额交易报告义务，3万元未达标准，一般按标准客户尽职调查办理即可。" />
          <Text content="C：证照资料齐全、无其他高风险特征的普通企业开户，适用标准客户尽职调查流程，不需强化调查。" />
          <Text content="D：5万元境内转账未达到大额交易报告标准（个人账户境内转账报告起点为50万元），手机银行渠道本身也不是启动强化尽职调查的事由。" />
          <Button label="重新作答" onClick={() => setChoice('')} />
        </Section>
      )}
    </Stack>
  );
}
