export default function App() {
  const [price, setPrice] = useState(45);
  const [qty, setQty] = useState(500);
  const [discount, setDiscount] = useState(95);
  const [freight, setFreight] = useState(300);
  const goods = price * qty * discount / 100;
  const total = goods + freight;
  const d = discount / 10;
  return (
    <Stack>
      <Section title="采购参数">
        <NumberInput label="单价" value={price} onChange={setPrice} min={1} step={1} unit="元" />
        <NumberInput label="数量" value={qty} onChange={setQty} min={1} step={1} unit="个" />
        <Slider label="折扣" value={discount} onChange={setDiscount} min={50} max={100} step={1} unit="%" />
        <NumberInput label="运费" value={freight} onChange={setFreight} min={0} step={10} unit="元" />
      </Section>
      <Section title="总价">
        <Stat label="应付总额" value={total.toFixed(2)} unit="元" />
        <Text content={`货款 ${price} 元 × ${qty} 个 × ${d} 折 = ${goods.toFixed(2)} 元，加运费 ${freight} 元，合计 ${total.toFixed(2)} 元`} muted />
        <Button
          label="起草采购申请"
          primary
          onClick={() => ask(`请按单价 ${price} 元、数量 ${qty} 个、${d} 折，运费 ${freight} 元（应付总额 ${total.toFixed(2)} 元）起草一份办公用品采购申请`)}
        />
      </Section>
    </Stack>
  );
}
