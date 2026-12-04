import { register } from 'node:module';

register('./esm-ext-loader.mjs', import.meta.url);
