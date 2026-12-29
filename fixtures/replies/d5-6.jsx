export default function App() {
  const items = [
    { title: '需求申报', description: '使用部门提交采购需求与技术参数' },
    { title: '预算审核', description: '财务核对预算科目与资金来源' },
    { title: '招标', description: '招标进行中：编制招标文件、发布公告、接收投标' },
    { title: '评标', description: '组建评标委员会，开展技术与商务评审' },
    { title: '合同签订', description: '确定中标人，商务谈判与用印归档' },
    { title: '验收', description: '到货验收、入库与付款结算' }
  ];
  const [current, setCurrent] = useState(2);
  const options = items.map((it, i) => ({ value: String(i), label: `${i + 1}. ${it.title}` }));
  return (
    <Stack>
      <Progress label="已完成环节" value={current} max={items.length} unit="个" />
      <Steps items={items} current={current} />
      <Note text={items[current].description} tone="info" />
      <Stack row>
        <Select label="当前环节" value={String(current)} options={options} onChange={(v) => setCurrent(Number(v))} />
        <Button
          label="进入下一环节"
          primary
          onClick={() => setCurrent((c) => Math.min(c + 1, items.length - 1))}
        />
      </Stack>
    </Stack>
  );
}
