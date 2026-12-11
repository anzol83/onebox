import { AiTextTool } from '../../components/tools/AiTextTool';

export default function Paraphraser() {
  return (
    <AiTextTool
      task="paraphrase"
      optionLabel="Writing style"
      defaultOption="standard"
      options={[
        { value: 'standard', label: 'Standard' },
        { value: 'professional', label: 'Professional' },
        { value: 'simple', label: 'Simple' },
        { value: 'academic', label: 'Academic' },
        { value: 'casual', label: 'Casual' },
        { value: 'human', label: 'Humanize' },
      ]}
      optionHints={{
        human:
          'Rewrites in plain, natural language with varied sentence rhythm, and cleans up phrases typical of AI-generated text. Results vary, and no tool can guarantee how AI detectors will score a text.',
      }}
      actionLabel="Paraphrase"
      outputLabel="Paraphrased text"
      placeholder="Type or paste the text you want to rewrite…"
    />
  );
}
