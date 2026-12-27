export default function App() {
  const [price, setPrice] = useState(45);
  const [qty, setQty] = useState(200);
  const [discount, setDiscount] = useState(95); // 95 表示 95 折
  const total = price * qty * discount / 100;
  return (
    <Stack>
      <Section title="采购参数">
        <Slider label="单价" value={price} onChange={setPrice} min={10} max={100} unit="元" />
        <Slider label="数量" value={qty} onChange={setQty} min={50} max={500} step={10} unit="件" />
        <Slider label="折扣" value={discount} onChange={setDiscount} min={80} max={100} step={1} unit="折" />
      </Section>
      <Section title="费用汇总">
        <Stat label="原价小计" value={(price * qty).toFixed(2)} unit="元" />
        <Stat label="折后总额" value={total.toFixed(2)} unit="元" tone="success" />
        <Note text={`单价 ${price} 元 × 数量 ${qty} 件 × ${discount} 折 = ${total.toFixed(2)} 元`} />
      </Section>
      <Button
        label="按此方案起草采购申请"
        primary
        onClick={() => ask(`请按单价 ${price} 元、数量 ${qty} 件、${discount} 折（合计 ${total.toFixed(2)} 元）起草一份办公用品采购申请`)}
      />
    </Stack>
  );
}
