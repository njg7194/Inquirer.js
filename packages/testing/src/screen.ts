import { stripVTControlCharacters } from 'node:util';
import MuteStream from 'mute-stream';
import type { Context, Prompt } from '@inquirer/type';
import { BufferedStream } from './buffered-stream.js';

export type KeypressEvent = {
  name?: string;
  ctrl?: boolean;
  meta?: boolean;
  shift?: boolean;
};

export class Screen {
  #input: MuteStream;
  #output: BufferedStream;

  constructor() {
    this.#input = new MuteStream();
    this.#input.unmute();
    this.#output = new BufferedStream();
  }

  get input(): MuteStream {
    return this.#input;
  }

  get output(): BufferedStream {
    return this.#output;
  }

  getScreen({ raw }: { raw?: boolean } = {}): string {
    const lastScreen = this.#output.getLastChunk({ raw: Boolean(raw) });
    return raw ? lastScreen : stripVTControlCharacters(lastScreen).trim();
  }

  getFullOutput(): string {
    return this.#output.getFullOutput();
  }

  events = {
    keypress: (key: string | KeypressEvent): void => {
      if (typeof key === 'string') {
        this.#input.emit('keypress', null, { name: key });
      } else {
        this.#input.emit('keypress', null, key);
      }
    },
    type: (text: string): void => {
      this.#input.write(text);
      for (const char of text) {
        this.#input.emit('keypress', null, { name: char });
      }
    },
  };

  clear(): void {
    // Recreate streams to ensure clean state after prompts close readline
    this.#input = new MuteStream();
    this.#input.unmute();
    this.#output = new BufferedStream();
  }

  /**
   * Register a custom prompt for mocking.
   * Returns a wrapped version that uses the shared screen I/O.
   */
  register<Value, Config>(prompt: Prompt<Value, Config>): Prompt<Value, Config> {
    return (config: Config, context?: Context): Promise<Value> => {
      return prompt(config, {
        ...context,
        input: this.#input,
        output: this.#output,
      });
    };
  }
}
