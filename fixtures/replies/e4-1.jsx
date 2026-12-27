export default function App() {
  const [price, setPrice] = useState(45);
  const [qty, setQty] = useState(500);
  const [discount, setDiscount] = useState(95);
  const [freight, setFreight] = useState(300);

  const round = (n) => Math.round(n * 100) / 100;
  const original = round(price * qty);
  const goods = round(price * qty * discount / 100);
  const saved = round(original - goods);
  const total = round(goods + freight);

  return (
    <Stack>
      <Section title="采购参数">
        <Slider label="单价" value={price} onChange={setPrice} min={1} max={200} unit="元" />
        <NumberInput label="数量" value={qty} onChange={setQty} min={1} max={10000} unit="件" />
        <Slider label="折扣" value={discount} onChange={setDiscount} min={50} max={100} step={0.5} unit="%" />
        <NumberInput label="运费" value={freight} onChange={setFreight} min={0} max={5000} step={10} unit="元" />
      </Section>
      <Section title="金额测算">
        <Stat label="原价合计" value={original} unit="元" />
        <Stat label="折扣后货款" value={goods} unit="元" />
        <Stat label="优惠金额" value={saved} unit="元" />
        <Stat label="运费" value={freight} unit="元" />
        <Stat label="总价" value={total} unit="元" tone="success" />
        <Note text={`${price} 元 × ${qty} 件 × ${discount}% = ${goods} 元，加运费 ${freight} 元，合计 ${total} 元`} tone="info" />
      </Section>
      <Button
        label="按这个方案起草采购申请"
        primary
        onClick={() => ask(`请按单价 ${price} 元、数量 ${qty} 件、${discount} 折，折扣后货款 ${goods} 元，运费 ${freight} 元，总价 ${total} 元起草一份办公用品采购申请`)}
      />
    </Stack>
  );
}
