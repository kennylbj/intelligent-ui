import { antdKit, Stack, TextInput } from '@kennylbj/intelligent-ui/antd';
import { useDraft } from '@kennylbj/intelligent-ui/kit';
import { useState } from 'react';

export const App = () => {
  const [name, setName] = useState('');
  return (
    <Stack>
      <TextInput label="Name" value={name} onChange={setName} />
    </Stack>
  );
};
export { antdKit, useDraft };
