import { daily } from './daily.ts';
onmessage = (e: MessageEvent<string>) => { try { postMessage(daily(e.data)); } catch (err) { postMessage({ error: String(err) }); } };
