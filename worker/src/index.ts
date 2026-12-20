export default {
  async fetch(): Promise<Response> {
    return new Response('Darts-WM Worker', { status: 200 });
  },
};
