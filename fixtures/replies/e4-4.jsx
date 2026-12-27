export default function App() {
  const [price, setPrice] = useState(45);
  const [qty, setQty] = useState(500);
  const [disc, setDisc] = useState(9.5);
  const [freight, setFreight] = useState(300);
  const raw = price * qty;
  const goods = Math.round(raw * disc / 10 * 100) / 100;
  const saved = Math.round((raw - goods) * 100) / 100;
  const total = Math.round((goods + freight) * 100) / 100;
  return (
    <Stack>
      <Section title="采购方案">
        <NumberInput label="单价" value={price} onChange={setPrice} min={0.01} step={1} unit="元" />
        <NumberInput label="数量" value={qty} onChange={setQty} min={1} step={1} unit="件" />
        <Slider label="折扣" value={disc} onChange={setDisc} min={5} max={10} step={0.1} unit="折" />
        <NumberInput label="运费" value={freight} onChange={setFreight} min={0} step={10} unit="元" />
      </Section>
      <Section title="金额">
        <Stat label="折前金额" value={raw} unit="元" />
        <Stat label="优惠金额" value={saved} unit="元" />
        <Stat label="商品折后金额" value={goods} unit="元" />
        <Stat label="运费" value={freight} unit="元" />
        <Stat label="应付合计" value={total} unit="元" tone="success" />
      </Section>
      <Note text={`计算：${price} 元 × ${qty} 件 × ${disc} 折 = ${goods} 元，另加运费 ${freight} 元，合计 ${total} 元`} tone="info" />
      <Button
        label="按此方案起草采购申请"
        primary
        onClick={() => ask(`请按单价 ${price} 元、数量 ${qty} 件、${disc} 折（商品折后 ${goods} 元），另加运费 ${freight} 元，合计 ${total} 元，起草一份办公用品采购申请。`)}
      />
    </Stack>
  );
}
