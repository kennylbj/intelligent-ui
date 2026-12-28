export default function App() {
  const [type, setType] = useState('annual');
  const [days, setDays] = useState(1);
  const [reason, setReason] = useState('');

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
        <NumberInput label="Number of days" value={days} onChange={setDays} min={1} max={60} unit="days" />
        <TextInput
          label="Reason"
          value={reason}
          placeholder="e.g. family trip, medical appointment"
          onChange={setReason}
        />
      </Section>
      <Button
        label="Write my request"
        primary
        onClick={() =>
          ask(
            `Write a leave request for ${days} day${days === 1 ? '' : 's'} of ${
              type === 'annual' ? 'annual' : type === 'personal' ? 'personal' : 'sick'
            } leave. Reason: ${reason || 'not specified'}.`
          )
        }
      />
    </Stack>
  );
}
