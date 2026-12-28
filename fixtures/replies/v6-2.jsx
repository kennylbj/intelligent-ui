export default function App() {
  const options = [
    { value: '', label: '请选择一个答案' },
    { value: 'a', label: 'A. 对用户输入做黑名单过滤' },
    { value: 'b', label: 'B. 使用参数化查询（预编译语句）' },
    { value: 'c', label: 'C. 在浏览器端用 JavaScript 校验输入' },
    { value: 'd', label: 'D. 隐藏数据库报错信息' },
  ];
  const [answer, setAnswer] = useState('');
  const answered = answer !== '';
  const isCorrect = answer === 'b';
  return (
    <Stack>
      <Section title="网络安全单选题">
        <Text content="以下哪种做法能从根本上防止 SQL 注入？" />
        <Select label="你的答案" value={answer} options={options} onChange={setAnswer} />
      </Section>
      {answered && (
        <Section title="判定与解析">
          <Note
            tone={isCorrect ? 'success' : 'error'}
            text={isCorrect ? '回答正确！' : '回答错误。正确答案是 B：使用参数化查询（预编译语句）。'}
          />
          <Text content="为什么选 B：参数化查询把用户输入当作纯数据绑定到占位符上，SQL 语句的结构在编译阶段就已固定，输入无法改变语法，所以从根本上消除了注入。" />
          <Text content="其他选项的问题：A 黑名单过滤容易被绕过，攻击者可用大小写混写、编码、注释符等变形；C 前端校验可以绕过，因为请求可以不经浏览器直接发给服务器；D 隐藏报错信息只是减少信息泄露，属于辅助的纵深防御措施，并不能阻止注入发生。" muted />
        </Section>
      )}
    </Stack>
  );
}
