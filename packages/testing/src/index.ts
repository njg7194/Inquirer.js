import { stripVTControlCharacters } from 'node:util';
import MuteStream from 'mute-stream';
import type { Prompt, Context } from '@inquirer/type';
import { BufferedStream } from './buffered-stream.js';

export async function render<Value, const Config>(
  prompt: Prompt<Value, Config>,
  config: Config,
  options?: Context,
): Promise<{
  answer: Promise<Value>;
  input: MuteStream;
  events: {
    keypress: (
      key: string | { name?: string; ctrl?: boolean; meta?: boolean; shift?: boolean },
    ) => void;
    type: (text: string) => void;
  };
  getScreen: ({ raw }?: { raw?: boolean }) => string;
  getFullOutput: ({ raw }?: { raw?: boolean }) => string;
}> {
  const input = new MuteStream();
  input.unmute();

  const output = new BufferedStream();

  const answer = prompt(config, { input, output, ...options });

  // Wait for event listeners to be ready
  await Promise.resolve();
  await Promise.resolve();

  const events = {
    keypress(
      key:
        | string
        | {
            name?: string;
            ctrl?: boolean;
            meta?: boolean;
            shift?: boolean;
          },
    ) {
      if (typeof key === 'string') {
        input.emit('keypress', null, { name: key });
      } else {
        input.emit('keypress', null, key);
      }
    },
    type(text: string) {
      input.write(text);
      for (const char of text) {
        input.emit('keypress', null, { name: char });
      }
    },
  };

  return {
    answer,
    input,
    events,
    getScreen: ({ raw }: { raw?: boolean } = {}): string => {
      const lastScreen = output.getLastChunk({ raw: Boolean(raw) });
      return raw ? lastScreen : stripVTControlCharacters(lastScreen).trim();
    },
    getFullOutput: ({ raw }: { raw?: boolean } = {}): string => {
      const fullOutput = output.getFullOutput();
      return raw ? fullOutput : stripVTControlCharacters(fullOutput);
    },
  };
}
