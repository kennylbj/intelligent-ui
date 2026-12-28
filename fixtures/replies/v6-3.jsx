export default function App() {
  const [choice, setChoice] = useState('');
  const answer = 'B';
  const options = [
    { value: 'A', label: 'A. 在页面里用 JavaScript 过滤掉引号等特殊字符' },
    { value: 'B', label: 'B. 使用参数化查询（预编译语句）' },
    { value: 'C', label: 'C. 把 select、drop 等关键字替换为空' },
    { value: 'D', label: 'D. 只在前端限制输入框的长度' },
  ];
  const correct = choice === answer;
  return (
    <Stack>
      <Section title="单选题（网络安全）">
        <Text content="某登录接口的 SQL 由字符串拼接生成。以下做法中，能从根因上防止 SQL 注入的是：" />
        <Select label="请选择答案" value={choice} options={options} onChange={setChoice} />
        {choice !== '' && (
          <Note
            tone={correct ? 'success' : 'error'}
            text={correct ? '回答正确！答案是 B。' : '回答错误，正确答案是 B。'}
          />
        )}
        {choice !== '' && (
          <Text
            muted
            content="解析：参数化查询让 SQL 语句结构与数据在数据库端分离，用户输入永远只被当作值，不参与语法解析，因此引号、注释符、堆叠语句等都失效。A、D 仅在客户端或前端生效，抓包改包即可绕过；C 属于黑名单过滤，容易用大小写、注释、编码（如 sel/**/ect、UNION%0A）等方式绕过，而且可能误伤正常数据。"
          />
        )}
      </Section>
    </Stack>
  );
}
