export default function App() {
  const steps = [
    { title: 'Request', description: 'Requirement raised and confirmed' },
    { title: 'Budget approval', description: 'Funds checked and approved' },
    { title: 'Tender', description: 'Documents issued, bids collected — in progress' },
    { title: 'Evaluation', description: 'Bids compared and supplier selected' },
    { title: 'Contract', description: 'Terms agreed and signed' },
    { title: 'Acceptance', description: 'Goods or services received and accepted' },
  ];
  const current = 2;
  return (
    <Stack>
      <Section title="Purchasing progress">
        <Steps items={steps} current={current} />
      </Section>
      <Stack row>
        <Stat label="Stage" value={current + 1} unit={`of ${steps.length}`} />
        <Tag text="Tender in progress" color="blue" />
      </Stack>
    </Stack>
  );
}
