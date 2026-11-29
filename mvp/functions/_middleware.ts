import { evaluateEdgeRequest, type EdgePolicyEnv } from '../src/server/edgePolicy';

interface PagesMiddlewareContext {
  request: Request;
  env: EdgePolicyEnv;
  next: () => Promise<Response>;
}

export async function onRequest(context: PagesMiddlewareContext): Promise<Response> {
  const decision = evaluateEdgeRequest(context.request, context.env);

  if (decision.action !== 'next') {
    return decision.response;
  }

  const response = await context.next();
  if (!decision.addNoIndexHeader) {
    return response;
  }

  const nextResponse = new Response(response.body, response);
  nextResponse.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  return nextResponse;
}
