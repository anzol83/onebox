import { AiTextTool } from '../../components/tools/AiTextTool';

export default function Summarizer() {
  return (
    <AiTextTool
      task="summarize"
      optionLabel="Summary length"
      defaultOption="medium"
      options={[
        { value: 'short', label: 'Short' },
        { value: 'medium', label: 'Medium' },
        { value: 'detailed', label: 'Detailed' },
      ]}
      actionLabel="Summarize"
      outputLabel="Summary"
      placeholder="Paste an article, report or notes to summarize…"
    />
  );
}
