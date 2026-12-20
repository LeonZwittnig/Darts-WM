import { handle, type Env } from './router';
import { makeSources } from './sources';

export default {
  fetch(req: Request, env: Env): Promise<Response> {
    return handle(req, env, makeSources(env));
  },
};
