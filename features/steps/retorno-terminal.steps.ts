import assert from 'node:assert/strict';
import { After, Given, Then, When } from '@cucumber/cucumber';
import { Subscription } from 'rxjs';
import { SharedEventStream } from '../../src/app/intents/services/shared-event-stream';
import type { ViewerEvent } from '../../src/app/intents/models/intent-view.models';

class ReturnSource {
  onmessage: ((event: { data: string }) => void) | null = null;
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  closed = false;
  constructor(readonly url: string) {}
  close(): void {
    this.closed = true;
  }
  message(): void {
    this.onmessage?.({ data: JSON.stringify({ type: 'change' }) });
  }
}

let stream: SharedEventStream;
let sources: ReturnSource[];
let subscriptions: Subscription[];
let received: ViewerEvent[][];
let late: (() => void) | undefined;

Given('el transporte de retorno con dos consumidores', () => {
  sources = [];
  received = [[], []];
  stream = new SharedEventStream('default', (url) => {
    const source = new ReturnSource(url);
    sources.push(source);
    return source;
  });
  subscriptions = received.map((events) => stream.events.subscribe((event) => events.push(event)));
});
After(() => {
  subscriptions?.forEach((subscription) => subscription.unsubscribe());
  stream?.destroy();
});
Then('existe una sola conexión física de retorno', () => {
  assert.equal(sources.filter((source) => !source.closed).length, 1);
});
When('llega un cambio al transporte de retorno', () => {
  sources.filter((source) => !source.closed).forEach((source) => source.message());
});
Then('ambos consumidores reciben el cambio de retorno', () => {
  assert.deepEqual(
    received.map((events) => events.length),
    [1, 1],
  );
});
When('se retira el primer consumidor de retorno', () => subscriptions[0].unsubscribe());
Then('el segundo consumidor recibe el cambio de retorno', () => assert.equal(received[1].length, 1));
When('el transporte de retorno cambia a beta', () => {
  const handler = sources[0].onmessage;
  late = () => handler?.({ data: JSON.stringify({ type: 'change' }) });
  stream.setSpace('beta');
});
Then('la conexión anterior de retorno está cerrada', () => assert.equal(sources[0].closed, true));
When('llega un cambio tardío del space anterior de retorno', () => late?.());
Then('ningún consumidor recibe el cambio tardío de retorno', () => {
  assert.deepEqual(
    received.map((events) => events.length),
    [0, 0],
  );
});
