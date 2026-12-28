export default function App() {
  const [ans, setAns] = useState('');
  const correct = 'A';
  const options = [
    { value: '', label: '请选择答案' },
    { value: 'A', label: 'A. 使用参数化查询（预编译语句）绑定用户输入' },
    { value: 'B', label: 'B. 在前端用正则过滤掉单引号和注释符' },
    { value: 'C', label: 'C. 只要 SQL 写在存储过程里就不会有注入' },
    { value: 'D', label: 'D. SQL 注入只能读取数据，无法修改或删除' },
  ];
  const picked = options.find((o) => o.value === ans);
  const detail = {
    A: 'A. 正确。预编译语句先把 SQL 模板编译好，再绑定参数；用户输入始终只作为数据参与运算，不会改变语句结构，因此引号、注释符、AND 1=1 之类都只被当作普通字面值。',
    B: 'B. 错误。前端过滤形同虚设，请求可以被抓包工具直接重放；后端的黑名单/正则也极易被编码、大小写、注释符等手段绕过。',
    C: 'C. 错误。存储过程内部若用 EXEC + 字符串拼接动态 SQL（例如动态拼表名、排序字段），同样会产生注入，需要参数化调用。',
    D: 'D. 错误。SQL 注入既可以读数据，也可以 UPDATE/DELETE、写 webshell（如读写文件）、通过堆叠查询执行其他语句，危害远不止“读到数据”。',
  };
  return (
    <Stack>
      <Section title="单选题">
        <Text content="某系统登录接口由后端拼接 SQL 语句完成认证，要从根本上消除 SQL 注入风险，最正确的做法是？" />
        <Select label="请选择答案" value={ans} options={options} onChange={setAns} />
        {ans === '' ? (
          <Note text="选择一个选项后查看结果与解析。" tone="info" />
        ) : ans === correct ? (
          <Note text="✔ 回答正确！关键是让用户输入只作为“数据”，不进入“语句结构”。" tone="success" />
        ) : (
          <Note text={`✘ 回答错误。你选的是 ${picked.label}，正确答案是 A。`} tone="error" />
        )}
      </Section>
      {ans !== '' && (
        <Section title="逐项解析">
          <Stack>
            <Text content={detail.A} />
            <Text content={detail.B} muted={ans !== 'B'} />
            <Text content={detail.C} muted={ans !== 'C'} />
            <Text content={detail.D} muted={ans !== 'D'} />
          </Stack>
        </Section>
      )}
    </Stack>
  );
}
