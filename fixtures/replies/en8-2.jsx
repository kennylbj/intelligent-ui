export default function App() {
  const [type, setType] = useState('annual');
  const [days, setDays] = useState(3);
  const [reason, setReason] = useState('');

  const labels = {
    annual: 'Annual leave',
    personal: 'Personal leave',
    sick: 'Sick leave',
  };

  return (
    <Stack>
      <Section title="Leave request">
        <Select
          label="Type of leave"
          value={type}
          onChange={setType}
          options={[
            { value: 'annual', label: 'Annual leave' },
            { value: 'personal', label: 'Personal leave' },
            { value: 'sick', label: 'Sick leave' },
          ]}
        />
        <NumberInput
          label="Number of days"
          value={days}
          onChange={setDays}
          min={1}
          max={60}
          unit="days"
        />
        <TextInput
          label="Reason"
          value={reason}
          placeholder="e.g. Family trip, medical appointment..."
          onChange={setReason}
        />
        <Button
          label="Write the request"
          primary
          onClick={() =>
            ask(
              `Write a leave request for ${days} day${days === 1 ? '' : 's'} of ${labels[type].toLowerCase()}.${
                reason.trim() ? ` Reason: ${reason.trim()}.` : ''
              }`
            )
          }
        />
      </Section>
    </Stack>
  );
}
