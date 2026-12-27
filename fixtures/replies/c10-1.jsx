export default function App() {
  const [price, setPrice] = useState(45);
  const [qty, setQty] = useState(200);
  const [discount, setDiscount] = useState(95);

  const round = (n) => Math.round(n * 100) / 100;
  const original = round(price * qty);
  const total = round(price * qty * discount / 100);
  const saved = round(original - total);

  return (
    <Stack>
      <Section title="采购参数">
        <Slider label="单价" value={price} onChange={setPrice} min={1} max={200} unit="元" />
        <NumberInput label="数量" value={qty} onChange={setQty} min={1} max={10000} unit="件" />
        <Slider label="折扣" value={discount} onChange={setDiscount} min={50} max={100} step={0.5} unit="%" />
      </Section>
      <Section title="金额测算">
        <Stat label="原价合计" value={original} unit="元" />
        <Stat label="折扣后总价" value={total} unit="元" tone="success" />
        <Stat label="优惠金额" value={saved} unit="元" />
        <Note text={`${discount} 折：单价 ${price} 元 × ${qty} 件 × ${discount}% = ${total} 元`} tone="info" />
      </Section>
      <Button
        label="按这个方案起草采购申请"
        primary
        onClick={() => ask(`请按单价 ${price} 元、数量 ${qty} 件、${discount} 折（总价 ${total} 元）起草一份办公用品采购申请`)}
      />
    </Stack>
  );
}
