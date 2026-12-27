export default function App() {
  const [answer, setAnswer] = useState('');
  const correct = 'C';
  const options = [
    { value: '', label: '请选择…' },
    { value: 'A', label: 'A. 交易金额未达到大额报告标准的，一律不需要报告' },
    { value: 'B', label: 'B. 应当先取得客户同意，再决定是否提交报告' },
    { value: 'C', label: 'C. 只要有合理理由怀疑与洗钱活动相关，不论金额大小都应提交可疑交易报告' },
    { value: 'D', label: 'D. 可疑交易报告应由金融机构负责人直接报送公安机关' },
  ];
  const right = answer === correct;
  const explanation =
    '依据《金融机构大额交易和可疑交易报告管理办法》第十一条：金融机构发现或者有合理理由怀疑客户、客户的资金或者其他资产、客户的交易或者试图进行的交易与洗钱、恐怖融资等犯罪活动相关的，不论所涉资金金额或者资产价值大小，应当提交可疑交易报告。' +
    '大额交易报告有固定的金额标准（如现金收支人民币5万元以上），那是另一套并行的制度，可疑交易报告没有金额门槛，故A错。' +
    '报告不需要客户同意，金融机构对报告内容和客户信息负有保密义务，不得向客户或其他人员提供，故B错。' +
    '可疑交易报告是报送中国反洗钱监测分析中心，不是直接报公安机关，故D错。';
  return (
    <Stack>
      <Section title="反洗钱单选题">
        <Text content="关于可疑交易报告的要求，下列哪一说法是正确的？" />
        <Select label="你的答案" value={answer} options={options} onChange={setAnswer} />
      </Section>
      {answer ? (
        <Section title="判题结果">
          <Note tone={right ? 'success' : 'error'} text={right ? '回答正确！答案就是 C。' : `回答错误，正确答案是 ${correct}。`} />
          <Text content={explanation} muted />
          <Button label="重新选择" onClick={() => setAnswer('')} />
        </Section>
      ) : (
        <Text content="选好答案后会自动显示对错与解析。" muted />
      )}
    </Stack>
  );
}
