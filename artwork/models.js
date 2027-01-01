// The same provider mark appears on every model it publishes, including
// in the result, mobile dock and benchmark rows. Use a neutral disc so the
// mark's colors stay legible against both charcoal and selection yellow.
const modelArt = model => Art.svg(MODELS[model].by);
{
  const provider = (name, mark, size, color) => {
    const at = (96 - size) / 2;
    Art.add(name, '<circle cx="48" cy="48" r="45" fill="#fff"/>' + Art.logo(mark, color, at, at, size));
  };
  provider('Google', 'google', 66);
  provider('OpenAI', 'openai', 62, '#101010');
  provider('Alibaba', 'alibaba', 65);
  provider('Meta', 'meta', 64, '#0867df');
  provider('Mistral', 'mistral', 64);
  provider('Z.ai', 'zai', 57, '#101010');
  provider('DeepSeek', 'deepseek', 68, '#4d6bfe');
  provider('Moonshot', 'moonshot', 60, '#101010');
  provider('Thinking Machines', 'thinking', 62);
}
