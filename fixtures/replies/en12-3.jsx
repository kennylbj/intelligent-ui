export default function App() {
  const steps = [
    { title: 'Request', description: 'Purchase need raised and specified' },
    { title: 'Budget approval', description: 'Spending signed off' },
    { title: 'Tender', description: 'In progress — suppliers invited and bids being collected' },
    { title: 'Evaluation', description: 'Bids compared and awarded' },
    { title: 'Contract', description: 'Terms agreed and signed' },
    { title: 'Acceptance', description: 'Goods or services received and accepted' },
  ];
  const current = 2;
  return (
    <Stack>
      <Progress label="Stages completed" value={current} max={steps.length} unit=" stages" />
      <Steps items={steps} current={current} />
      <Note text="Tender is under way: 2 of 6 stages are complete, and the next milestone is evaluation of the returned bids." tone="info" />
    </Stack>
  );
}
