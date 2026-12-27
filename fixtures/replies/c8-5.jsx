export default function App() {
  const [tech, setTech] = useState(85);
  const [biz, setBiz] = useState(90);
  const [price, setPrice] = useState(70);
  const total = tech * 0.5 + biz * 0.3 + price * 0.2;
  return (
    <Stack>
      <Section title="各分项得分">
        <Slider label="技术（50%）" value={tech} onChange={setTech} min={0} max={100} unit="分" />
        <Slider label="商务（30%）" value={biz} onChange={setBiz} min={0} max={100} unit="分" />
        <Slider label="价格（20%）" value={price} onChange={setPrice} min={0} max={100} unit="分" />
      </Section>
      <Section title="加权总分">
        <Stat label="综合得分" value={total.toFixed(2)} unit="分" tone={total >= 80 ? "success" : total >= 60 ? "warning" : "danger"} />
        <Text content={`技术 ${(tech * 0.5).toFixed(1)} 分 · 商务 ${(biz * 0.3).toFixed(1)} 分 · 价格 ${(price * 0.2).toFixed(1)} 分`} muted />
      </Section>
    </Stack>
  );
}
