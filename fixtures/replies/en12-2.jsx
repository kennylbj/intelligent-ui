export default function App() {
  const items = [
    { title: 'Request', description: 'Purchase need raised and confirmed' },
    { title: 'Budget approval', description: 'Funds approved for the purchase' },
    { title: 'Tender', description: 'In progress — tender documents issued' },
    { title: 'Evaluation', description: 'Bids compared and supplier selected' },
    { title: 'Contract', description: 'Terms agreed and signed' },
    { title: 'Acceptance', description: 'Goods or services received and accepted' },
  ];
  return (
    <Stack>
      <Section title="Purchasing process">
        <Steps items={items} current={2} />
      </Section>
      <Note text="Three of six steps remain before the process closes." tone="info" />
    </Stack>
  );
}
