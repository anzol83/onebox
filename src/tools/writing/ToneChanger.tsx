import { AiTextTool } from '../../components/tools/AiTextTool';

export default function ToneChanger() {
  return (
    <AiTextTool
      task="tone"
      optionLabel="Tone"
      defaultOption="professional"
      options={[
        { value: 'professional', label: 'Professional' },
        { value: 'friendly', label: 'Friendly' },
        { value: 'formal', label: 'Formal' },
        { value: 'casual', label: 'Casual' },
        { value: 'confident', label: 'Confident' },
      ]}
      actionLabel="Rewrite"
      outputLabel="Rewritten text"
      placeholder="Paste an email, message or paragraph…"
    />
  );
}
