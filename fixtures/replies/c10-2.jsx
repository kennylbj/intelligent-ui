export default function App() {
  const [price, setPrice] = useState(45);
  const [qty, setQty] = useState(200);
  const [discount, setDiscount] = useState(95);

  const subtotal = price * qty;
  const total = Number((subtotal * discount / 100).toFixed(2));
  const saved = Number((subtotal - total).toFixed(2));

  return (
    <Stack>
      <Section title="采购参数">
        <NumberInput label="单价" value={price} onChange={setPrice} min={1} step={1} unit="元" />
        <NumberInput label="数量" value={qty} onChange={setQty} min={1} step={1} unit="个" />
        <Slider label="折扣（按原价的百分比结算）" value={discount} onChange={setDiscount} min={50} max={100} step={1} unit="%" />
        <Note text={`当前按原价的 ${discount}% 结算，相当于 ${(discount / 10).toFixed(1)} 折。`} tone="info" />
      </Section>

      <Section title="金额汇总">
        <Stat label="原价小计" value={subtotal} unit="元" />
        <Stat label="优惠金额" value={saved} unit="元" tone="success" />
        <Stat label="应付总价" value={total} unit="元" tone="success" />
      </Section>

      <Button
        label="按此方案起草采购申请"
        primary
        onClick={() => ask(`请按单价 ${price} 元、数量 ${qty}、折扣 ${discount}%（原价小计 ${subtotal} 元，优惠 ${saved} 元，应付 ${total} 元）的方案，起草一份办公用品采购申请。`)}
      />
    </Stack>
  );
}
