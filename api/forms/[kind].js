import { handleForm } from '../../server/handler.ts';

export default {
  fetch: (request) => handleForm(request, process.env),
};
